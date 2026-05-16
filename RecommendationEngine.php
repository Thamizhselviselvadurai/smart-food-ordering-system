<?php
// Smart Recommendation Engine

require_once __DIR__ . '/../config/db.php';

class RecommendationEngine {
    private $conn;
    
    public function __construct($connection) {
        $this->conn = $connection;
    }
    
    // ===== MOOD-BASED RECOMMENDATIONS =====
    public function getMoodBasedRecommendations($mood) {
        $recommendations = [
            'tired' => [
                'food_type' => 'energetic',
                'description' => 'You seem tired! Let\'s energize you.',
                'categories' => ['Protein Bowl', 'Biryani', 'Burger'],
                'avoid' => 'heavy, heavy_spicy'
            ],
            'stressed' => [
                'food_type' => 'comfort',
                'description' => 'Comfort food for stressful times!',
                'categories' => ['Pizza', 'Burger', 'Butter Chicken'],
                'avoid' => 'spicy'
            ],
            'sick' => [
                'food_type' => 'light',
                'description' => 'Get well soon! Light & healthy food recommended.',
                'categories' => ['Soup', 'Salad', 'Healthy Bowls'],
                'avoid' => 'spicy, oily'
            ],
            'happy' => [
                'food_type' => 'celebration',
                'description' => 'Let\'s celebrate with yummy food!',
                'categories' => ['Pizza', 'Sushi', 'Burger',],
                'avoid' => 'none'
            ],
            'hungry' => [
                'food_type' => 'filling',
                'description' => 'Very hungry? Let\'s get something filling!',
                'categories' => ['Biryani', 'Burger', 'Pizza'],
                'avoid' => 'light'
            ]
        ];
        
        return isset($recommendations[$mood]) ? $recommendations[$mood] : $recommendations['happy'];
    }
    
    // ===== BUDGET-BASED RECOMMENDATIONS =====
    public function getBudgetBasedSuggestions($budget) {
        if ($budget <= 100) {
            $max_price = 100;
            $suggestion = "Budget-friendly options available!";
        } elseif ($budget <= 300) {
            $max_price = 300;
            $suggestion = "Good value meals in your budget!";
        } else {
            $max_price = 999999;
            $suggestion = "Premium dining options available!";
        }
        
        $query = "SELECT m.item_id, m.item_name, m.price, m.category, r.name, r.restaurant_id 
                  FROM menu_items m 
                  JOIN restaurants r ON m.restaurant_id = r.restaurant_id 
                  WHERE m.price <= ? AND m.is_available = 1 
                  LIMIT 10";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $max_price);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $items = [];
        while ($row = $result->fetch_assoc()) {
            $items[] = $row;
        }
        
        return [
            'budget' => $budget,
            'suggestion' => $suggestion,
            'max_price' => $max_price,
            'items' => $items
        ];
    }
    
    // ===== WEATHER-BASED RECOMMENDATIONS =====
    public function getWeatherBasedSuggestions($weather_condition) {
        $weather_map = [
            'hot' => ['Juice', 'Cold Beverage', 'Ice Cream', 'Salad'],
            'cold' => ['Tea', 'Soup', 'Hot Beverage', 'Hot Meals'],
            'rainy' => ['Tea', 'Soup', 'Samosa', 'Warm Beverages'],
            'normal' => [] // All items
        ];
        
        $suitable_weather = $weather_map[$weather_condition] ?? [];
        
        if (empty($suitable_weather)) {
            // Get random popular items if weather is 'normal'
            $query = "SELECT m.item_id, m.item_name, m.price, m.category, r.name, r.restaurant_id 
                      FROM menu_items m 
                      JOIN restaurants r ON m.restaurant_id = r.restaurant_id 
                      WHERE m.is_available = 1 
                      ORDER BY RAND() LIMIT 8";
            $stmt = $this->conn->prepare($query);
        } else {
            // Get items suitable for the weather
            $placeholders = implode(',', array_fill(0, count($suitable_weather), '?'));
            $query = "SELECT m.item_id, m.item_name, m.price, m.category, r.name, r.restaurant_id 
                      FROM menu_items m 
                      JOIN restaurants r ON m.restaurant_id = r.restaurant_id 
                      WHERE m.is_available = 1 
                      AND (m.category IN ($placeholders) OR m.weather_suitable = ?)
                      LIMIT 8";
            $stmt = $this->conn->prepare($query);
            $stmt->bind_param(str_repeat('s', count($suitable_weather)) . 's', ...$suitable_weather, $weather_condition);
        }
        
        $stmt->execute();
        $result = $stmt->get_result();
        
        $items = [];
        while ($row = $result->fetch_assoc()) {
            $items[] = $row;
        }
        
        return [
            'weather' => $weather_condition,
            'suggestion' => "Perfect for $weather_condition weather!",
            'items' => $items
        ];
    }
    
    // ===== HEALTH MODE RECOMMENDATIONS =====
    public function getHealthModeRecommendations($user_id, $health_mode) {
        $health_categories = [
            'weight_loss' => ['health_category' => 'healthy', 'max_calories' => 400],
            'gym_diet' => ['health_category' => 'balanced', 'max_calories' => 600],
            'sick_mode' => ['health_category' => 'light', 'max_calories' => 300],
            'diabetic_friendly' => ['health_category' => 'healthy', 'max_calories' => 350],
            'normal' => ['health_category' => '', 'max_calories' => 999999]
        ];
        
        $params = $health_categories[$health_mode] ?? $health_categories['normal'];
        
        if ($params['health_category'] === '') {
            $query = "SELECT m.item_id, m.item_name, m.price, m.health_category, r.name, r.restaurant_id 
                      FROM menu_items m 
                      JOIN restaurants r ON m.restaurant_id = r.restaurant_id 
                      WHERE m.is_available = 1 
                      ORDER BY m.price ASC LIMIT 8";
            $stmt = $this->conn->prepare($query);
        } else {
            $query = "SELECT m.item_id, m.item_name, m.price, m.health_category, m.calories, r.name, r.restaurant_id 
                      FROM menu_items m 
                      JOIN restaurants r ON m.restaurant_id = r.restaurant_id 
                      WHERE m.is_available = 1 
                      AND m.health_category = ? 
                      AND m.calories <= ? 
                      ORDER BY m.price ASC LIMIT 8";
            $stmt = $this->conn->prepare($query);
            $stmt->bind_param("si", $params['health_category'], $params['max_calories']);
        }
        
        $stmt->execute();
        $result = $stmt->get_result();
        
        $items = [];
        while ($row = $result->fetch_assoc()) {
            $items[] = $row;
        }
        
        return [
            'health_mode' => $health_mode,
            'suggestion' => ucfirst(str_replace('_', ' ', $health_mode)) . ' items perfect for you!',
            'items' => $items
        ];
    }
    
    // ===== COMBO SUGGESTIONS =====
    public function getComboSuggestions($restaurant_id, $selected_item_id = null) {
        if ($selected_item_id) {
            $query = "SELECT cs.combo_id, cs.combo_name, cs.combo_description, 
                      m1.item_name as base_item, m1.price as base_price,
                      m2.item_name as suggested_item, m2.price as suggested_price,
                      cs.discount_percentage 
                      FROM combo_suggestions cs 
                      JOIN menu_items m1 ON cs.base_item_id = m1.item_id 
                      JOIN menu_items m2 ON cs.suggested_item_id = m2.item_id 
                      WHERE cs.restaurant_id = ? 
                      AND cs.base_item_id = ?";
            $stmt = $this->conn->prepare($query);
            $stmt->bind_param("ii", $restaurant_id, $selected_item_id);
        } else {
            $query = "SELECT cs.combo_id, cs.combo_name, cs.combo_description, 
                      m1.item_name as base_item, m1.price as base_price,
                      m2.item_name as suggested_item, m2.price as suggested_price,
                      cs.discount_percentage 
                      FROM combo_suggestions cs 
                      JOIN menu_items m1 ON cs.base_item_id = m1.item_id 
                      JOIN menu_items m2 ON cs.suggested_item_id = m2.item_id 
                      WHERE cs.restaurant_id = ? 
                      LIMIT 5";
            $stmt = $this->conn->prepare($query);
            $stmt->bind_param("i", $restaurant_id);
        }
        
        $stmt->execute();
        $result = $stmt->get_result();
        
        $combos = [];
        while ($row = $result->fetch_assoc()) {
            $row['total_savings'] = ($row['base_price'] + $row['suggested_price']) * $row['discount_percentage'] / 100;
            $combos[] = $row;
        }
        
        return $combos;
    }
    
    // ===== PERSONALIZED RECOMMENDATIONS BASED ON EATING HABITS =====
    public function getPersonalizedRecommendations($user_id) {
        // Get user's most frequently ordered items
        $query = "SELECT m.item_id, m.item_name, m.price, m.health_category, r.name, r.restaurant_id, 
                  eh.order_count 
                  FROM eating_habits eh 
                  JOIN menu_items m ON eh.item_id = m.item_id 
                  JOIN restaurants r ON m.restaurant_id = r.restaurant_id 
                  WHERE eh.user_id = ? 
                  ORDER BY eh.order_count DESC, eh.last_ordered_at DESC 
                  LIMIT 5";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $habits = [];
        while ($row = $result->fetch_assoc()) {
            $habits[] = $row;
        }
        
        return [
            'recent_favorites' => $habits,
            'suggestion' => 'Based on your ordering history'
        ];
    }
}

$recommender = new RecommendationEngine($conn);
?>
