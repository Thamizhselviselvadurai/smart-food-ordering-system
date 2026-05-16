<?php
// ============================================
// CART API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/db.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'get':    handleGetCart(); break;
    case 'add':    handleAddToCart(); break;
    case 'update': handleUpdateCart(); break;
    case 'remove': handleRemoveFromCart(); break;
    case 'clear':  handleClearCart(); break;
    default: echo apiResponse(false, 'Invalid action');
}

function handleGetCart() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $query = "SELECT c.cart_id, c.item_id, c.restaurant_id, c.quantity,
              m.item_name, m.price, m.category, m.image_url,
              r.name as restaurant_name, (m.price * c.quantity) as subtotal
              FROM cart c
              JOIN menu_items m ON c.item_id = m.item_id
              JOIN restaurants r ON c.restaurant_id = r.restaurant_id
              WHERE c.user_id = ? ORDER BY c.added_at DESC";
    $stmt = $conn->prepare($query);
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $items = [];
    $total = 0;
    while ($row = $result->fetch_assoc()) {
        $total += floatval($row['subtotal']);
        $items[] = $row;
    }
    echo apiResponse(true, 'Cart retrieved', ['items' => $items, 'count' => count($items), 'total' => $total]);
}

function handleAddToCart() {
    global $conn;
    if (!isRequestMethod('POST')) { echo apiResponse(false, 'POST required'); return; }
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $data = getJsonInput();
    $item_id = intval($data['item_id'] ?? 0);
    $restaurant_id = intval($data['restaurant_id'] ?? 0);
    $quantity = intval($data['quantity'] ?? 1);

    if (!$item_id || !$restaurant_id) { echo apiResponse(false, 'Item ID and Restaurant ID required'); return; }

    // Upsert
    $check = $conn->prepare("SELECT cart_id, quantity FROM cart WHERE user_id = ? AND item_id = ?");
    $check->bind_param("ii", $user_id, $item_id);
    $check->execute();
    $existing = $check->get_result()->fetch_assoc();

    if ($existing) {
        $new_qty = $existing['quantity'] + $quantity;
        $stmt = $conn->prepare("UPDATE cart SET quantity = ? WHERE cart_id = ?");
        $stmt->bind_param("ii", $new_qty, $existing['cart_id']);
        $stmt->execute();
    } else {
        $stmt = $conn->prepare("INSERT INTO cart (user_id, item_id, restaurant_id, quantity) VALUES (?, ?, ?, ?)");
        $stmt->bind_param("iiii", $user_id, $item_id, $restaurant_id, $quantity);
        $stmt->execute();
    }
    echo apiResponse(true, 'Item added to cart');
}

function handleUpdateCart() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }
    $data = getJsonInput();
    $cart_id = intval($data['cart_id'] ?? 0);
    $quantity = intval($data['quantity'] ?? 1);

    if ($quantity <= 0) {
        $stmt = $conn->prepare("DELETE FROM cart WHERE cart_id = ? AND user_id = ?");
        $stmt->bind_param("ii", $cart_id, $user_id);
    } else {
        $stmt = $conn->prepare("UPDATE cart SET quantity = ? WHERE cart_id = ? AND user_id = ?");
        $stmt->bind_param("iii", $quantity, $cart_id, $user_id);
    }
    $stmt->execute();
    echo apiResponse(true, 'Cart updated');
}

function handleRemoveFromCart() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }
    $cart_id = intval($_GET['cart_id'] ?? 0);
    $stmt = $conn->prepare("DELETE FROM cart WHERE cart_id = ? AND user_id = ?");
    $stmt->bind_param("ii", $cart_id, $user_id);
    $stmt->execute();
    echo apiResponse(true, 'Item removed');
}

function handleClearCart() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }
    $stmt = $conn->prepare("DELETE FROM cart WHERE user_id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    echo apiResponse(true, 'Cart cleared');
}
?>
