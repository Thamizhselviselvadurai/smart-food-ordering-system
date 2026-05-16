<?php
// ============================================
// ORDER TRACKING API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/db.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'status':
        $order_id = intval($_GET['order_id'] ?? 0);
        $user_id = getCurrentUserId();
        $stmt = $conn->prepare("SELECT order_id, order_status, estimated_delivery_time, ordered_at, delivered_at FROM orders WHERE order_id = ? AND user_id = ?");
        $stmt->bind_param("ii", $order_id, $user_id);
        $stmt->execute();
        $order = $stmt->get_result()->fetch_assoc();
        echo $order ? apiResponse(true, 'Order status', $order) : apiResponse(false, 'Order not found');
        break;

    case 'update_status':
        // Demo endpoint to simulate status changes
        $data = getJsonInput();
        $order_id = intval($data['order_id'] ?? 0);
        $status = $data['status'] ?? '';
        $valid = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];
        if (!in_array($status, $valid)) { echo apiResponse(false, 'Invalid status'); break; }

        $stmt = $conn->prepare("UPDATE orders SET order_status = ? WHERE order_id = ?");
        $stmt->bind_param("si", $status, $order_id);
        $stmt->execute();

        if ($status === 'delivered') {
            $stmt = $conn->prepare("UPDATE orders SET delivered_at = NOW() WHERE order_id = ?");
            $stmt->bind_param("i", $order_id);
            $stmt->execute();
        }

        echo apiResponse(true, 'Status updated');
        break;

    default:
        echo apiResponse(false, 'Invalid action');
}
?>
