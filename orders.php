<?php
// ============================================
// ORDERS API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/db.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'place':     handlePlaceOrder(); break;
    case 'history':   handleOrderHistory(); break;
    case 'details':   handleOrderDetails(); break;
    case 'cancel':    handleCancelOrder(); break;
    default: echo apiResponse(false, 'Invalid action');
}

function handlePlaceOrder() {
    global $conn;
    if (!isRequestMethod('POST')) { echo apiResponse(false, 'POST required'); return; }
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $data = getJsonInput();
    $delivery_address = $data['delivery_address'] ?? '';
    $instructions = $data['special_instructions'] ?? '';
    $order_type = $data['order_type'] ?? 'delivery';

    // Get cart items
    $stmt = $conn->prepare("SELECT c.*, m.price, m.item_name, m.health_category FROM cart c JOIN menu_items m ON c.item_id = m.item_id WHERE c.user_id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $cart_result = $stmt->get_result();

    if ($cart_result->num_rows === 0) { echo apiResponse(false, 'Cart is empty'); return; }

    $cart_items = [];
    $total = 0;
    $restaurant_id = null;
    while ($row = $cart_result->fetch_assoc()) {
        $cart_items[] = $row;
        $total += $row['price'] * $row['quantity'];
        $restaurant_id = $row['restaurant_id'];
    }

    // Create order
    $stmt = $conn->prepare("INSERT INTO orders (user_id, restaurant_id, total_amount, order_type, delivery_address, special_instructions, estimated_delivery_time) VALUES (?, ?, ?, ?, ?, ?, 30)");
    $stmt->bind_param("iidsss", $user_id, $restaurant_id, $total, $order_type, $delivery_address, $instructions);
    if (!$stmt->execute()) { echo apiResponse(false, 'Failed to create order'); return; }
    $order_id = $conn->insert_id;

    // Insert order items + update eating habits
    $item_stmt = $conn->prepare("INSERT INTO order_items (order_id, item_id, quantity, price) VALUES (?, ?, ?, ?)");
    $habit_stmt = $conn->prepare("INSERT INTO eating_habits (user_id, item_id, restaurant_id, order_count, last_ordered_at, category_preference) VALUES (?, ?, ?, 1, NOW(), ?) ON DUPLICATE KEY UPDATE order_count = order_count + 1, last_ordered_at = NOW()");

    foreach ($cart_items as $item) {
        $item_stmt->bind_param("iiid", $order_id, $item['item_id'], $item['quantity'], $item['price']);
        $item_stmt->execute();
        $cat = $item['health_category'] ?? '';
        $habit_stmt->bind_param("iiis", $user_id, $item['item_id'], $item['restaurant_id'], $cat);
        $habit_stmt->execute();
    }

    // Clear cart
    $stmt = $conn->prepare("DELETE FROM cart WHERE user_id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();

    echo apiResponse(true, 'Order placed successfully', ['order_id' => $order_id, 'total' => $total]);
}

function handleOrderHistory() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $stmt = $conn->prepare("SELECT o.*, r.name as restaurant_name,
        (SELECT GROUP_CONCAT(CONCAT(m.item_name, ' x', oi.quantity) SEPARATOR ', ')
         FROM order_items oi JOIN menu_items m ON oi.item_id = m.item_id WHERE oi.order_id = o.order_id) as items_summary
        FROM orders o JOIN restaurants r ON o.restaurant_id = r.restaurant_id
        WHERE o.user_id = ? ORDER BY o.ordered_at DESC");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $orders = [];
    while ($row = $result->fetch_assoc()) { $orders[] = $row; }
    echo apiResponse(true, 'Order history', $orders);
}

function handleOrderDetails() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }
    $order_id = intval($_GET['order_id'] ?? 0);

    $stmt = $conn->prepare("SELECT o.*, r.name as restaurant_name FROM orders o JOIN restaurants r ON o.restaurant_id = r.restaurant_id WHERE o.order_id = ? AND o.user_id = ?");
    $stmt->bind_param("ii", $order_id, $user_id);
    $stmt->execute();
    $order = $stmt->get_result()->fetch_assoc();
    if (!$order) { echo apiResponse(false, 'Order not found'); return; }

    $stmt = $conn->prepare("SELECT oi.*, m.item_name, m.category FROM order_items oi JOIN menu_items m ON oi.item_id = m.item_id WHERE oi.order_id = ?");
    $stmt->bind_param("i", $order_id);
    $stmt->execute();
    $items = $stmt->get_result();
    $order['items'] = [];
    while ($row = $items->fetch_assoc()) { $order['items'][] = $row; }

    echo apiResponse(true, 'Order details', $order);
}

function handleCancelOrder() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }
    $data = getJsonInput();
    $order_id = intval($data['order_id'] ?? $_GET['order_id'] ?? 0);

    $stmt = $conn->prepare("UPDATE orders SET order_status = 'cancelled' WHERE order_id = ? AND user_id = ? AND order_status IN ('pending', 'confirmed')");
    $stmt->bind_param("ii", $order_id, $user_id);
    $stmt->execute();
    echo $stmt->affected_rows > 0 ? apiResponse(true, 'Order cancelled') : apiResponse(false, 'Cannot cancel this order');
}
?>
