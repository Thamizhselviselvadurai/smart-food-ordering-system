<?php
// ============================================
// MENU API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../utils/CrowdAnalysis.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'get':
        $restaurant_id = intval($_GET['restaurant_id'] ?? 0);
        if (!$restaurant_id) { echo apiResponse(false, 'Restaurant ID required'); break; }
        $menu = $restaurantHelper->getRestaurantMenu($restaurant_id);
        echo apiResponse(true, 'Menu retrieved', $menu);
        break;

    case 'item':
        $item_id = intval($_GET['item_id'] ?? 0);
        if (!$item_id) { echo apiResponse(false, 'Item ID required'); break; }
        $query = "SELECT m.*, r.name as restaurant_name FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id WHERE m.item_id = ?";
        $stmt = $conn->prepare($query);
        $stmt->bind_param("i", $item_id);
        $stmt->execute();
        $result = $stmt->get_result();
        $item = $result->fetch_assoc();
        if ($item) {
            echo apiResponse(true, 'Item found', $item);
        } else {
            echo apiResponse(false, 'Item not found');
        }
        break;

    case 'search':
        $term = '%' . ($_GET['term'] ?? '') . '%';
        $query = "SELECT m.*, r.name as restaurant_name FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id WHERE m.is_available = 1 AND (m.item_name LIKE ? OR m.category LIKE ?) LIMIT 20";
        $stmt = $conn->prepare($query);
        $stmt->bind_param("ss", $term, $term);
        $stmt->execute();
        $result = $stmt->get_result();
        $items = [];
        while ($row = $result->fetch_assoc()) { $items[] = $row; }
        echo apiResponse(true, 'Search results', $items);
        break;

    default:
        echo apiResponse(false, 'Invalid action');
}
?>
