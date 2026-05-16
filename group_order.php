<?php
// ============================================
// GROUP ORDER API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/db.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'create':     handleCreate(); break;
    case 'join':       handleJoin(); break;
    case 'add_item':   handleAddItem(); break;
    case 'details':    handleDetails(); break;
    case 'close':      handleClose(); break;
    case 'split_bill': handleSplitBill(); break;
    default: echo apiResponse(false, 'Invalid action');
}

function handleCreate() {
    global $conn;
    if (!isRequestMethod('POST')) { echo apiResponse(false, 'POST required'); return; }
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $data = getJsonInput();
    $restaurant_id = intval($data['restaurant_id'] ?? 0);
    $group_name = $data['group_name'] ?? 'My Group';
    $group_code = strtoupper(substr(md5(uniqid()), 0, 6));

    $stmt = $conn->prepare("INSERT INTO group_orders (creator_id, restaurant_id, group_name, group_code) VALUES (?, ?, ?, ?)");
    $stmt->bind_param("iiss", $user_id, $restaurant_id, $group_name, $group_code);
    if (!$stmt->execute()) { echo apiResponse(false, 'Failed to create group'); return; }
    $group_order_id = $conn->insert_id;

    // Add creator as first member
    $stmt = $conn->prepare("INSERT INTO group_order_members (group_order_id, user_id) VALUES (?, ?)");
    $stmt->bind_param("ii", $group_order_id, $user_id);
    $stmt->execute();

    echo apiResponse(true, 'Group order created', [
        'group_order_id' => $group_order_id,
        'group_code' => $group_code
    ]);
}

function handleJoin() {
    global $conn;
    if (!isRequestMethod('POST')) { echo apiResponse(false, 'POST required'); return; }
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $data = getJsonInput();
    $group_code = $data['group_code'] ?? '';

    $stmt = $conn->prepare("SELECT group_order_id, order_status FROM group_orders WHERE group_code = ?");
    $stmt->bind_param("s", $group_code);
    $stmt->execute();
    $group = $stmt->get_result()->fetch_assoc();

    if (!$group) { echo apiResponse(false, 'Group not found'); return; }
    if ($group['order_status'] === 'closed' || $group['order_status'] === 'ordered') {
        echo apiResponse(false, 'This group order is already closed');
        return;
    }

    // Check if already a member
    $check = $conn->prepare("SELECT member_id FROM group_order_members WHERE group_order_id = ? AND user_id = ?");
    $check->bind_param("ii", $group['group_order_id'], $user_id);
    $check->execute();
    if ($check->get_result()->num_rows > 0) {
        echo apiResponse(true, 'Already a member', ['group_order_id' => $group['group_order_id']]);
        return;
    }

    $stmt = $conn->prepare("INSERT INTO group_order_members (group_order_id, user_id) VALUES (?, ?)");
    $stmt->bind_param("ii", $group['group_order_id'], $user_id);
    $stmt->execute();

    // Update member count
    $conn->prepare("UPDATE group_orders SET total_members = total_members + 1 WHERE group_order_id = ?")->execute() || true;
    $upd = $conn->prepare("UPDATE group_orders SET total_members = total_members + 1 WHERE group_order_id = ?");
    $upd->bind_param("i", $group['group_order_id']);
    $upd->execute();

    echo apiResponse(true, 'Joined group order', ['group_order_id' => $group['group_order_id']]);
}

function handleAddItem() {
    global $conn;
    if (!isRequestMethod('POST')) { echo apiResponse(false, 'POST required'); return; }
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $data = getJsonInput();
    $group_order_id = intval($data['group_order_id'] ?? 0);
    $item_id = intval($data['item_id'] ?? 0);
    $quantity = intval($data['quantity'] ?? 1);

    // Get item price
    $stmt = $conn->prepare("SELECT price FROM menu_items WHERE item_id = ?");
    $stmt->bind_param("i", $item_id);
    $stmt->execute();
    $item = $stmt->get_result()->fetch_assoc();
    if (!$item) { echo apiResponse(false, 'Item not found'); return; }

    $price = $item['price'];

    $stmt = $conn->prepare("INSERT INTO group_order_items (group_order_id, user_id, item_id, quantity, price) VALUES (?, ?, ?, ?, ?)");
    $stmt->bind_param("iiiid", $group_order_id, $user_id, $item_id, $quantity, $price);
    $stmt->execute();

    // Update totals
    $item_total = $price * $quantity;
    $stmt = $conn->prepare("UPDATE group_orders SET total_amount = total_amount + ? WHERE group_order_id = ?");
    $stmt->bind_param("di", $item_total, $group_order_id);
    $stmt->execute();

    $stmt = $conn->prepare("UPDATE group_order_members SET member_total = member_total + ? WHERE group_order_id = ? AND user_id = ?");
    $stmt->bind_param("dii", $item_total, $group_order_id, $user_id);
    $stmt->execute();

    echo apiResponse(true, 'Item added to group order');
}

function handleDetails() {
    global $conn;
    $group_order_id = intval($_GET['group_order_id'] ?? 0);
    if (!$group_order_id) { echo apiResponse(false, 'Group order ID required'); return; }

    $stmt = $conn->prepare("SELECT go.*, r.name as restaurant_name FROM group_orders go JOIN restaurants r ON go.restaurant_id = r.restaurant_id WHERE go.group_order_id = ?");
    $stmt->bind_param("i", $group_order_id);
    $stmt->execute();
    $group = $stmt->get_result()->fetch_assoc();
    if (!$group) { echo apiResponse(false, 'Group order not found'); return; }

    // Get members with their items
    $stmt = $conn->prepare("SELECT gom.*, u.username FROM group_order_members gom JOIN users u ON gom.user_id = u.user_id WHERE gom.group_order_id = ?");
    $stmt->bind_param("i", $group_order_id);
    $stmt->execute();
    $members_result = $stmt->get_result();

    $members = [];
    while ($member = $members_result->fetch_assoc()) {
        // Get items for each member
        $items_stmt = $conn->prepare("SELECT goi.*, m.item_name FROM group_order_items goi JOIN menu_items m ON goi.item_id = m.item_id WHERE goi.group_order_id = ? AND goi.user_id = ?");
        $items_stmt->bind_param("ii", $group_order_id, $member['user_id']);
        $items_stmt->execute();
        $items_result = $items_stmt->get_result();
        $member['items'] = [];
        while ($item = $items_result->fetch_assoc()) { $member['items'][] = $item; }
        $members[] = $member;
    }

    $group['members'] = $members;
    echo apiResponse(true, 'Group order details', $group);
}

function handleClose() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }
    $data = getJsonInput();
    $group_order_id = intval($data['group_order_id'] ?? 0);

    $stmt = $conn->prepare("UPDATE group_orders SET order_status = 'ordered' WHERE group_order_id = ? AND creator_id = ?");
    $stmt->bind_param("ii", $group_order_id, $user_id);
    $stmt->execute();
    echo $stmt->affected_rows > 0 ? apiResponse(true, 'Group order finalized') : apiResponse(false, 'Only the creator can finalize');
}

function handleSplitBill() {
    global $conn;
    $group_order_id = intval($_GET['group_order_id'] ?? 0);

    $stmt = $conn->prepare("SELECT total_amount FROM group_orders WHERE group_order_id = ?");
    $stmt->bind_param("i", $group_order_id);
    $stmt->execute();
    $group = $stmt->get_result()->fetch_assoc();
    if (!$group) { echo apiResponse(false, 'Group not found'); return; }

    $stmt = $conn->prepare("SELECT gom.user_id, gom.member_total, gom.payment_status, u.username,
        (SELECT COUNT(*) FROM group_order_items goi WHERE goi.group_order_id = gom.group_order_id AND goi.user_id = gom.user_id) as item_count
        FROM group_order_members gom JOIN users u ON gom.user_id = u.user_id WHERE gom.group_order_id = ?");
    $stmt->bind_param("i", $group_order_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $members = [];
    while ($row = $result->fetch_assoc()) { $members[] = $row; }

    echo apiResponse(true, 'Split bill', [
        'total_amount' => $group['total_amount'],
        'members' => $members
    ]);
}
?>
