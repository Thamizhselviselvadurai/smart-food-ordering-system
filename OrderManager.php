<?php
// Cart and Order Management

require_once __DIR__ . '/../config/db.php';

class CartManager {
    private $conn;
    
    public function __construct($connection) {
        $this->conn = $connection;
    }
    
    // Add item to cart
    public function addToCart($user_id, $item_id, $restaurant_id, $quantity = 1) {
        // Check if item already in cart (same restaurant)
        $check_query = "SELECT cart_id, quantity FROM cart WHERE user_id = ? AND item_id = ?";
        $check_stmt = $this->conn->prepare($check_query);
        $check_stmt->bind_param("ii", $user_id, $item_id);
        $check_stmt->execute();
        $result = $check_stmt->get_result();
        
        if ($result->num_rows > 0) {
            // Update quantity
            $row = $result->fetch_assoc();
            $new_quantity = $row['quantity'] + $quantity;
            $update_query = "UPDATE cart SET quantity = ? WHERE cart_id = ?";
            $update_stmt = $this->conn->prepare($update_query);
            $update_stmt->bind_param("ii", $new_quantity, $row['cart_id']);
            return $update_stmt->execute();
        } else {
            // Insert new item
            $insert_query = "INSERT INTO cart (user_id, item_id, restaurant_id, quantity) VALUES (?, ?, ?, ?)";
            $insert_stmt = $this->conn->prepare($insert_query);
            $insert_stmt->bind_param("iiii", $user_id, $item_id, $restaurant_id, $quantity);
            return $insert_stmt->execute();
        }
    }
    
    // Get cart items
    public function getCartItems($user_id) {
        $query = "SELECT c.cart_id, c.item_id, c.restaurant_id, c.quantity, 
                  m.item_name, m.price, m.category,
                  r.name as restaurant_name 
                  FROM cart c 
                  JOIN menu_items m ON c.item_id = m.item_id 
                  JOIN restaurants r ON c.restaurant_id = r.restaurant_id 
                  WHERE c.user_id = ? 
                  ORDER BY c.restaurant_id";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $cart_items = [];
        $total = 0;
        while ($row = $result->fetch_assoc()) {
            $row['subtotal'] = $row['price'] * $row['quantity'];
            $total += $row['subtotal'];
            $cart_items[] = $row;
        }
        
        return [
            'items' => $cart_items,
            'total' => $total,
            'count' => count($cart_items)
        ];
    }
    
    // Update cart item quantity
    public function updateCartQuantity($cart_id, $quantity) {
        if ($quantity <= 0) {
            return $this->removeFromCart($cart_id);
        }
        
        $query = "UPDATE cart SET quantity = ? WHERE cart_id = ?";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("ii", $quantity, $cart_id);
        return $stmt->execute();
    }
    
    // Remove item from cart
    public function removeFromCart($cart_id) {
        $query = "DELETE FROM cart WHERE cart_id = ?";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $cart_id);
        return $stmt->execute();
    }
    
    // Clear entire cart
    public function clearCart($user_id) {
        $query = "DELETE FROM cart WHERE user_id = ?";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $user_id);
        return $stmt->execute();
    }
    
    // Validate cart (all items from same restaurant)
    public function validateCart($user_id) {
        $query = "SELECT COUNT(DISTINCT restaurant_id) as restaurant_count FROM cart WHERE user_id = ?";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        $row = $result->fetch_assoc();
        
        return $row['restaurant_count'] <= 1;
    }
}

class OrderManager {
    private $conn;
    
    public function __construct($connection) {
        $this->conn = $connection;
    }
    
    // Place order
    public function placeOrder($user_id, $restaurant_id, $order_type, $delivery_address, $special_instructions) {
        // Get cart items
        $cart_query = "SELECT c.item_id, c.quantity, m.price FROM cart c 
                      JOIN menu_items m ON c.item_id = m.item_id 
                      WHERE c.user_id = ? AND c.restaurant_id = ?";
        $cart_stmt = $this->conn->prepare($cart_query);
        $cart_stmt->bind_param("ii", $user_id, $restaurant_id);
        $cart_stmt->execute();
        $cart_result = $cart_stmt->get_result();
        
        if ($cart_result->num_rows === 0) {
            return ['success' => false, 'message' => 'Cart is empty'];
        }
        
        // Calculate total
        $total_amount = 0;
        $cart_items = [];
        while ($row = $cart_result->fetch_assoc()) {
            $subtotal = $row['price'] * $row['quantity'];
            $total_amount += $subtotal;
            $cart_items[] = $row;
        }
        
        // Insert order
        $status = 'pending';
        $estimated_delivery_time = 30; // Default 30 minutes
        
        $order_query = "INSERT INTO orders (user_id, restaurant_id, total_amount, order_status, order_type, delivery_address, estimated_delivery_time, special_instructions) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
        $order_stmt = $this->conn->prepare($order_query);
        $order_stmt->bind_param("iidsssss", $user_id, $restaurant_id, $total_amount, $status, $order_type, $delivery_address, $estimated_delivery_time, $special_instructions);
        
        if ($order_stmt->execute()) {
            $order_id = $order_stmt->insert_id;
            
            // Insert order items
            $item_query = "INSERT INTO order_items (order_id, item_id, quantity, price) VALUES (?, ?, ?, ?)";
            $item_stmt = $this->conn->prepare($item_query);
            
            foreach ($cart_items as $item) {
                $item_stmt->bind_param("iiii", $order_id, $item['item_id'], $item['quantity'], $item['price']);
                $item_stmt->execute();
            }
            
            // Update eating habits
            $this->updateEatingHabits($user_id, $cart_items, $restaurant_id);
            
            // Clear cart
            $clear_query = "DELETE FROM cart WHERE user_id = ? AND restaurant_id = ?";
            $clear_stmt = $this->conn->prepare($clear_query);
            $clear_stmt->bind_param("ii", $user_id, $restaurant_id);
            $clear_stmt->execute();
            
            return ['success' => true, 'message' => 'Order placed successfully', 'order_id' => $order_id];
        } else {
            return ['success' => false, 'message' => 'Failed to place order'];
        }
    }
    
    // Get user orders
    public function getUserOrders($user_id) {
        $query = "SELECT o.order_id, o.restaurant_id, o.total_amount, o.order_status, o.order_type, 
                  o.delivery_address, o.estimated_delivery_time, o.ordered_at, o.delivered_at,
                  r.name as restaurant_name 
                  FROM orders o 
                  JOIN restaurants r ON o.restaurant_id = r.restaurant_id 
                  WHERE o.user_id = ? 
                  ORDER BY o.ordered_at DESC";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $orders = [];
        while ($row = $result->fetch_assoc()) {
            $orders[] = $row;
        }
        
        return $orders;
    }
    
    // Get order details
    public function getOrderDetails($order_id) {
        $order_query = "SELECT o.* FROM orders o WHERE o.order_id = ?";
        $order_stmt = $this->conn->prepare($order_query);
        $order_stmt->bind_param("i", $order_id);
        $order_stmt->execute();
        $order_result = $order_stmt->get_result();
        
        if ($order_result->num_rows === 0) {
            return null;
        }
        
        $order = $order_result->fetch_assoc();
        
        // Get order items
        $items_query = "SELECT oi.*, m.item_name, m.category FROM order_items oi 
                       JOIN menu_items m ON oi.item_id = m.item_id 
                       WHERE oi.order_id = ?";
        $items_stmt = $this->conn->prepare($items_query);
        $items_stmt->bind_param("i", $order_id);
        $items_stmt->execute();
        $items_result = $items_stmt->get_result();
        
        $order['items'] = [];
        while ($row = $items_result->fetch_assoc()) {
            $order['items'][] = $row;
        }
        
        return $order;
    }
    
    // Update order status
    public function updateOrderStatus($order_id, $status) {
        $valid_statuses = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
        
        if (!in_array($status, $valid_statuses)) {
            return false;
        }
        
        $query = "UPDATE orders SET order_status = ? WHERE order_id = ?";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("si", $status, $order_id);
        return $stmt->execute();
    }
    
    // Update eating habits
    private function updateEatingHabits($user_id, $cart_items, $restaurant_id) {
        foreach ($cart_items as $item) {
            $check_query = "SELECT habit_id FROM eating_habits WHERE user_id = ? AND item_id = ?";
            $check_stmt = $this->conn->prepare($check_query);
            $check_stmt->bind_param("ii", $user_id, $item['item_id']);
            $check_stmt->execute();
            $result = $check_stmt->get_result();
            
            if ($result->num_rows > 0) {
                $update_query = "UPDATE eating_habits SET order_count = order_count + 1, last_ordered_at = NOW() 
                                WHERE user_id = ? AND item_id = ?";
                $update_stmt = $this->conn->prepare($update_query);
                $update_stmt->bind_param("ii", $user_id, $item['item_id']);
                $update_stmt->execute();
            } else {
                $insert_query = "INSERT INTO eating_habits (user_id, item_id, restaurant_id, order_count, last_ordered_at) 
                                VALUES (?, ?, ?, 1, NOW())";
                $insert_stmt = $this->conn->prepare($insert_query);
                $insert_stmt->bind_param("iii", $user_id, $item['item_id'], $restaurant_id);
                $insert_stmt->execute();
            }
        }
    }
}

$cartManager = new CartManager($conn);
$orderManager = new OrderManager($conn);
?>
