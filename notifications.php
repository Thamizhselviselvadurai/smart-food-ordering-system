<?php
// ============================================
// SMART NOTIFICATIONS API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/db.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';
$user_id = getCurrentUserId();

switch ($action) {
    case 'get':
        if (!$user_id) { echo apiResponse(false, 'Not logged in'); break; }

        $notifications = [];

        // 1. Previously ordered food suggestions
        $stmt = $conn->prepare("SELECT m.item_id, m.item_name, m.price, r.name as restaurant_name, r.restaurant_id, eh.order_count, eh.last_ordered_at
            FROM eating_habits eh
            JOIN menu_items m ON eh.item_id = m.item_id
            JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE eh.user_id = ? ORDER BY eh.last_ordered_at DESC LIMIT 3");
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        while ($row = $result->fetch_assoc()) {
            $notifications[] = [
                'type' => 'reorder',
                'title' => 'Order again?',
                'message' => "You loved {$row['item_name']} from {$row['restaurant_name']}! Order it again?",
                'data' => $row
            ];
        }

        // 2. Time-based suggestions
        $hour = intval(date('H'));
        if ($hour >= 7 && $hour < 10) {
            $notifications[] = ['type' => 'suggestion', 'title' => 'Good Morning!', 'message' => 'Start your day with a healthy breakfast!', 'data' => null];
        } elseif ($hour >= 12 && $hour < 14) {
            $notifications[] = ['type' => 'suggestion', 'title' => 'Lunch Time!', 'message' => 'Check out today\'s lunch specials.', 'data' => null];
        } elseif ($hour >= 18 && $hour < 21) {
            $notifications[] = ['type' => 'suggestion', 'title' => 'Dinner Time!', 'message' => 'Browse our dinner menu for tonight.', 'data' => null];
        }

        // 3. Offers
        $notifications[] = [
            'type' => 'offer',
            'title' => 'Special Offer!',
            'message' => 'Get 15% off on orders above ₹500. Use code: FOOD15',
            'data' => ['code' => 'FOOD15', 'discount' => 15]
        ];

        echo apiResponse(true, 'Notifications', $notifications);
        break;

    default:
        echo apiResponse(false, 'Invalid action');
}
?>
