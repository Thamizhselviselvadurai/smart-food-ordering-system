<?php
// Recommendations and Smart Features API Endpoints

header('Content-Type: application/json');

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../utils/RecommendationEngine.php';
require_once __DIR__ . '/../utils/CrowdAnalysis.php';

setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? null;

if ($method === 'GET') {
    if ($action === 'mood_based') {
        $mood = $_GET['mood'] ?? 'happy';
        
        $recommendation = $recommender->getMoodBasedRecommendations($mood);
        echo json_encode(['success' => true, 'data' => $recommendation]);
        
    } elseif ($action === 'budget_based') {
        $budget = $_GET['budget'] ?? 300;
        
        $suggestions = $recommender->getBudgetBasedSuggestions($budget);
        echo json_encode(['success' => true, 'data' => $suggestions]);
        
    } elseif ($action === 'weather_based') {
        $weather = $_GET['weather'] ?? 'normal';
        
        $valid_weather = ['hot', 'cold', 'rainy', 'normal'];
        if (!in_array($weather, $valid_weather)) {
            echo json_encode(['success' => false, 'message' => 'Invalid weather condition']);
            exit();
        }
        
        $suggestions = $recommender->getWeatherBasedSuggestions($weather);
        echo json_encode(['success' => true, 'data' => $suggestions]);
        
    } elseif ($action === 'health_mode') {
        if (!isLoggedIn()) {
            echo json_encode(['success' => false, 'message' => 'Not logged in']);
            exit();
        }
        
        $user_id = getCurrentUserId();
        $health_mode = $_GET['health_mode'] ?? 'normal';
        
        $valid_modes = ['weight_loss', 'gym_diet', 'sick_mode', 'diabetic_friendly', 'normal'];
        if (!in_array($health_mode, $valid_modes)) {
            echo json_encode(['success' => false, 'message' => 'Invalid health mode']);
            exit();
        }
        
        // Update user's health mode
        $update_query = "UPDATE health_profiles SET health_mode = ? WHERE user_id = ?";
        $update_stmt = $conn->prepare($update_query);
        $update_stmt->bind_param("si", $health_mode, $user_id);
        $update_stmt->execute();
        
        $recommendations = $recommender->getHealthModeRecommendations($user_id, $health_mode);
        echo json_encode(['success' => true, 'data' => $recommendations]);
        
    } elseif ($action === 'combo_suggestions') {
        $restaurant_id = $_GET['restaurant_id'] ?? null;
        $item_id = $_GET['item_id'] ?? null;
        
        if (!$restaurant_id) {
            echo json_encode(['success' => false, 'message' => 'restaurant_id required']);
            exit();
        }
        
        $combos = $recommender->getComboSuggestions($restaurant_id, $item_id);
        echo json_encode(['success' => true, 'data' => $combos]);
        
    } elseif ($action === 'personalized') {
        if (!isLoggedIn()) {
            echo json_encode(['success' => false, 'message' => 'Not logged in']);
            exit();
        }
        
        $user_id = getCurrentUserId();
        $recommendations = $recommender->getPersonalizedRecommendations($user_id);
        echo json_encode(['success' => true, 'data' => $recommendations]);
        
    } elseif ($action === 'eating_analysis') {
        if (!isLoggedIn()) {
            echo json_encode(['success' => false, 'message' => 'Not logged in']);
            exit();
        }
        
        $user_id = getCurrentUserId();
        
        // Get eating habits
        $query = "SELECT eh.*, m.health_category, COUNT(eh.habit_id) as order_frequency
                  FROM eating_habits eh 
                  JOIN menu_items m ON eh.item_id = m.item_id 
                  WHERE eh.user_id = ? 
                  GROUP BY m.health_category 
                  ORDER BY order_frequency DESC";
        $stmt = $conn->prepare($query);
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $analysis = [
            'junk_food_count' => 0,
            'healthy_food_count' => 0,
            'total_orders' => 0,
            'insights' => [],
            'recommendation' => 'Keep it balanced!'
        ];
        
        while ($row = $result->fetch_assoc()) {
            $analysis['total_orders'] += $row['order_frequency'];
            if ($row['health_category'] === 'junk') {
                $analysis['junk_food_count'] += $row['order_frequency'];
            } elseif ($row['health_category'] === 'healthy') {
                $analysis['healthy_food_count'] += $row['order_frequency'];
            }
        }
        
        // Generate insights
        if ($analysis['total_orders'] > 0) {
            $junk_percentage = ($analysis['junk_food_count'] / $analysis['total_orders']) * 100;
            
            if ($junk_percentage > 70) {
                $analysis['recommendation'] = '⚠️ You frequently order junk food. Try more healthy options!';
                $analysis['insights'][] = 'Consider choosing items from the Healthy Bowls restaurant';
                $analysis['insights'][] = 'Try clicking "Sick Mode" to see light and healthy options';
            } elseif ($junk_percentage > 40) {
                $analysis['recommendation'] = '😊 Good balance! Keep maintaining healthy choices.';
            } else {
                $analysis['recommendation'] = '🏆 Excellent! You have a very healthy eating habit!';
            }
        }
        
        echo json_encode(['success' => true, 'data' => $analysis]);
        
    } else {
        echo json_encode(['success' => false, 'message' => 'Unknown action']);
    }
    
} else {
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
}
?>
