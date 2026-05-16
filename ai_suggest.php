<?php
// ============================================
// AI SUGGESTIONS API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../utils/RecommendationEngine.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'mood':
        $mood = $_GET['mood'] ?? 'happy';
        $suggestions = $recommender->getMoodBasedRecommendations($mood);
        // Also fetch matching items from DB
        $items = getMoodItems($mood, $suggestions);
        $suggestions['items'] = $items;
        echo apiResponse(true, 'Mood suggestions', $suggestions);
        break;

    case 'budget':
        $budget = floatval($_GET['budget'] ?? 200);
        echo apiResponse(true, 'Budget suggestions', $recommender->getBudgetBasedSuggestions($budget));
        break;

    case 'weather':
        $weather = $_GET['weather'] ?? 'normal';
        echo apiResponse(true, 'Weather suggestions', $recommender->getWeatherBasedSuggestions($weather));
        break;

    case 'health_mode':
        $user_id = getCurrentUserId();
        $mode = $_GET['health_mode'] ?? 'normal';
        echo apiResponse(true, 'Health mode suggestions', $recommender->getHealthModeRecommendations($user_id, $mode));
        break;

    case 'combos':
        $restaurant_id = intval($_GET['restaurant_id'] ?? 0);
        $item_id = intval($_GET['item_id'] ?? 0);
        echo apiResponse(true, 'Combo suggestions', $recommender->getComboSuggestions($restaurant_id, $item_id ?: null));
        break;

    case 'personalized':
        $user_id = getCurrentUserId();
        if (!$user_id) { echo apiResponse(false, 'Not logged in'); break; }
        echo apiResponse(true, 'Personalized', $recommender->getPersonalizedRecommendations($user_id));
        break;

    case 'eating_habits':
        $user_id = getCurrentUserId();
        if (!$user_id) { echo apiResponse(false, 'Not logged in'); break; }
        echo apiResponse(true, 'Eating habits', getEatingHabitsAnalysis($user_id));
        break;

    default:
        echo apiResponse(false, 'Invalid action');
}

function getMoodItems($mood, $suggestions) {
    global $conn;
    $categories = $suggestions['categories'] ?? [];
    if (empty($categories)) return [];

    $placeholders = implode(',', array_fill(0, count($categories), '?'));
    $query = "SELECT m.item_id, m.item_name, m.price, m.category, m.health_category, m.calories, r.name, r.restaurant_id
              FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
              WHERE m.is_available = 1 AND m.item_name IN ($placeholders) LIMIT 10";
    $stmt = $conn->prepare($query);
    $types = str_repeat('s', count($categories));
    $stmt->bind_param($types, ...$categories);
    $stmt->execute();
    $result = $stmt->get_result();

    $items = [];
    while ($row = $result->fetch_assoc()) { $items[] = $row; }

    // If no exact matches, get items by health category
    if (empty($items)) {
        $health_cat = ($mood === 'sick') ? 'healthy' : (($mood === 'tired') ? 'balanced' : 'balanced');
        $query = "SELECT m.item_id, m.item_name, m.price, m.category, m.health_category, m.calories, r.name, r.restaurant_id
                  FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
                  WHERE m.is_available = 1 AND m.health_category = ? LIMIT 8";
        $stmt = $conn->prepare($query);
        $stmt->bind_param("s", $health_cat);
        $stmt->execute();
        $result = $stmt->get_result();
        while ($row = $result->fetch_assoc()) { $items[] = $row; }
    }

    return $items;
}

function getEatingHabitsAnalysis($user_id) {
    global $conn;

    // Total orders
    $stmt = $conn->prepare("SELECT COUNT(*) as total FROM orders WHERE user_id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $total_orders = $stmt->get_result()->fetch_assoc()['total'];

    // Category breakdown
    $stmt = $conn->prepare("SELECT m.health_category, COUNT(*) as count
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.order_id
        JOIN menu_items m ON oi.item_id = m.item_id
        WHERE o.user_id = ? GROUP BY m.health_category");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $cat_result = $stmt->get_result();

    $categories = [];
    $total_items = 0;
    $junk_count = 0;
    $healthy_count = 0;
    while ($row = $cat_result->fetch_assoc()) {
        $categories[$row['health_category']] = $row['count'];
        $total_items += $row['count'];
        if ($row['health_category'] === 'junk') $junk_count = $row['count'];
        if ($row['health_category'] === 'healthy') $healthy_count = $row['count'];
    }

    $junk_pct = $total_items > 0 ? round(($junk_count / $total_items) * 100) : 0;
    $healthy_pct = $total_items > 0 ? round(($healthy_count / $total_items) * 100) : 0;

    // Top items
    $stmt = $conn->prepare("SELECT m.item_name, eh.order_count
        FROM eating_habits eh JOIN menu_items m ON eh.item_id = m.item_id
        WHERE eh.user_id = ? ORDER BY eh.order_count DESC LIMIT 5");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $top_result = $stmt->get_result();
    $top_items = [];
    while ($row = $top_result->fetch_assoc()) { $top_items[] = $row; }

    // Generate insights
    $insights = [];
    if ($junk_pct > 60) $insights[] = 'You frequently order junk food. Try adding more healthy options!';
    if ($healthy_pct > 60) $insights[] = 'Great job! You mostly eat healthy food.';
    if ($total_orders > 10) $insights[] = 'You are a regular customer! Check out our loyalty offers.';
    if ($total_orders === 0) $insights[] = 'Place your first order to see eating insights!';

    return [
        'analysis' => [
            'total_orders' => $total_orders,
            'total_items' => $total_items,
            'junk_percentage' => $junk_pct,
            'healthy_percentage' => $healthy_pct,
            'categories' => $categories
        ],
        'top_items' => $top_items,
        'insights' => $insights
    ];
}
?>
