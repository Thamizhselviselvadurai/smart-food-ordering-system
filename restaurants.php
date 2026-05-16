<?php
// ============================================
// RESTAURANTS API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../utils/CrowdAnalysis.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'get_all':
        echo apiResponse(true, 'Restaurants retrieved', $restaurantHelper->getAllRestaurants());
        break;
    case 'get':
        $id = intval($_GET['restaurant_id'] ?? 0);
        if (!$id) { echo apiResponse(false, 'Restaurant ID required'); break; }
        $r = $restaurantHelper->getRestaurantById($id);
        echo $r ? apiResponse(true, 'Restaurant found', $r) : apiResponse(false, 'Not found');
        break;
    case 'search':
        $term = $_GET['term'] ?? '';
        echo apiResponse(true, 'Search results', $restaurantHelper->searchRestaurants($term));
        break;
    case 'by_price':
        echo apiResponse(true, 'Results', $restaurantHelper->getRestaurantsByPrice($_GET['price_range'] ?? ''));
        break;
    case 'crowd':
        $id = intval($_GET['restaurant_id'] ?? 0);
        echo apiResponse(true, 'Crowd info', $crowdAnalysis->getCrowdiness($id));
        break;
    case 'best_time':
        $id = intval($_GET['restaurant_id'] ?? 0);
        echo apiResponse(true, 'Best time', $crowdAnalysis->getBestTimeToOrder($id));
        break;
    default:
        echo apiResponse(false, 'Invalid action');
}
?>
