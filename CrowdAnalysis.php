<?php
// Crowd Analysis and Restaurant Helpers

require_once __DIR__ . '/../config/db.php';

class CrowdAnalysis {
    private $conn;
    
    public function __construct($connection) {
        $this->conn = $connection;
    }
    
    // Get current crowdiness level for a restaurant at a specific time
    public function getCrowdiness($restaurant_id, $time = null) {
        if (!$time) {
            $time = date('Y-m-d H:i:s');
        }
        
        $query = "SELECT crowdiness_level, estimated_wait_time FROM crowd_data 
                  WHERE restaurant_id = ? 
                  ORDER BY date_time DESC LIMIT 1";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $restaurant_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows > 0) {
            return $result->fetch_assoc();
        }
        
        // Default if no data available
        return [
            'crowdiness_level' => 'light',
            'estimated_wait_time' => 10
        ];
    }
    
    // Get best time to order (least crowded time)
    public function getBestTimeToOrder($restaurant_id) {
        $query = "SELECT DATE_FORMAT(date_time, '%H:00') as hour, 
                  crowdiness_level, 
                  AVG(estimated_wait_time) as avg_wait
                  FROM crowd_data 
                  WHERE restaurant_id = ? 
                  GROUP BY DATE_FORMAT(date_time, '%H:00')
                  ORDER BY avg_wait ASC LIMIT 3";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $restaurant_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $best_times = [];
        while ($row = $result->fetch_assoc()) {
            $best_times[] = $row;
        }
        
        return [
            'restaurant_id' => $restaurant_id,
            'best_times' => $best_times,
            'suggestion' => empty($best_times) ? 'Order now!' : 'Order during less busy hours for faster service'
        ];
    }
    
    // Record crowd data (to be called periodically)
    public function recordCrowdData($restaurant_id, $crowdiness_level, $wait_time) {
        $query = "INSERT INTO crowd_data (restaurant_id, date_time, crowdiness_level, estimated_wait_time) 
                  VALUES (?, NOW(), ?, ?)";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("isi", $restaurant_id, $crowdiness_level, $wait_time);
        
        return $stmt->execute();
    }
    
    // Get crowdiness by day and time (for analytics)
    public function getCrowdinessByPattern($restaurant_id) {
        $query = "SELECT DATE_FORMAT(date_time, '%A %H:00') as time_slot, 
                  crowdiness_level, 
                  AVG(estimated_wait_time) as avg_wait, 
                  COUNT(*) as occurrences
                  FROM crowd_data 
                  WHERE restaurant_id = ? 
                  GROUP BY DATE_FORMAT(date_time, '%A %H:00')
                  ORDER BY occurrences DESC";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $restaurant_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $patterns = [];
        while ($row = $result->fetch_assoc()) {
            $patterns[] = $row;
        }
        
        return $patterns;
    }
}

class RestaurantHelper {
    private $conn;
    
    public function __construct($connection) {
        $this->conn = $connection;
    }
    
    // Get all restaurants
    public function getAllRestaurants() {
        $query = "SELECT r.*, 
                  COUNT(m.item_id) as menu_count,
                  AVG(cd.estimated_wait_time) as current_wait_time
                  FROM restaurants r 
                  LEFT JOIN menu_items m ON r.restaurant_id = m.restaurant_id 
                  LEFT JOIN crowd_data cd ON r.restaurant_id = cd.restaurant_id 
                  WHERE r.is_open = 1 
                  GROUP BY r.restaurant_id 
                  ORDER BY r.rating DESC";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $restaurants = [];
        while ($row = $result->fetch_assoc()) {
            $row['price_color'] = $this->getPriceColor($row['price_range']);
            $restaurants[] = $row;
        }
        
        return $restaurants;
    }
    
    // Get restaurant by ID
    public function getRestaurantById($restaurant_id) {
        $query = "SELECT * FROM restaurants WHERE restaurant_id = ?";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $restaurant_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows > 0) {
            $restaurant = $result->fetch_assoc();
            $restaurant['price_color'] = $this->getPriceColor($restaurant['price_range']);
            return $restaurant;
        }
        
        return null;
    }
    
    // Get restaurant menu
    public function getRestaurantMenu($restaurant_id) {
        $query = "SELECT * FROM menu_items WHERE restaurant_id = ? AND is_available = 1 ORDER BY category";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $restaurant_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $menu = [];
        while ($row = $result->fetch_assoc()) {
            $menu[] = $row;
        }
        
        return $menu;
    }
    
    // Get price color
    public function getPriceColor($price_range) {
        $colors = [
            'low' => '#28a745',      // Green
            'average' => '#ffc107',  // Yellow/Orange
            'high' => '#dc3545'      // Red
        ];
        
        return $colors[$price_range] ?? '#ffc107';
    }
    
    // Search restaurants by cuisine or location
    public function searchRestaurants($search_term) {
        $search_term = '%' . $search_term . '%';
        $query = "SELECT r.*, 
                  COUNT(m.item_id) as menu_count
                  FROM restaurants r 
                  LEFT JOIN menu_items m ON r.restaurant_id = m.restaurant_id 
                  WHERE (r.name LIKE ? 
                  OR r.cuisine_type LIKE ? 
                  OR r.location LIKE ?) 
                  AND r.is_open = 1 
                  GROUP BY r.restaurant_id 
                  ORDER BY r.rating DESC";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("sss", $search_term, $search_term, $search_term);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $restaurants = [];
        while ($row = $result->fetch_assoc()) {
            $row['price_color'] = $this->getPriceColor($row['price_range']);
            $restaurants[] = $row;
        }
        
        return $restaurants;
    }
    
    // Get restaurants by price range
    public function getRestaurantsByPrice($price_range) {
        $query = "SELECT r.* FROM restaurants r 
                  WHERE r.price_range = ? AND r.is_open = 1 
                  ORDER BY r.rating DESC";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("s", $price_range);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $restaurants = [];
        while ($row = $result->fetch_assoc()) {
            $row['price_color'] = $this->getPriceColor($row['price_range']);
            $restaurants[] = $row;
        }
        
        return $restaurants;
    }
    
    // Get nearby restaurants (using latitude/longitude)
    public function getNearbyRestaurants($user_lat, $user_lon, $max_distance = 5) {
        // Simple distance calculation (in km)
        // For production, use proper geospatial queries
        $query = "SELECT r.*, 
                  (6371 * acos(cos(radians(?)) * cos(radians(r.latitude)) * 
                  cos(radians(r.longitude) - radians(?)) + 
                  sin(radians(?)) * sin(radians(r.latitude)))) AS distance 
                  FROM restaurants r 
                  WHERE r.is_open = 1 
                  HAVING distance <= ? 
                  ORDER BY distance ASC";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("dddi", $user_lat, $user_lon, $user_lat, $max_distance);
        $stmt->execute();
        $result = $stmt->get_result();
        
        $restaurants = [];
        while ($row = $result->fetch_assoc()) {
            $row['price_color'] = $this->getPriceColor($row['price_range']);
            $restaurants[] = $row;
        }
        
        return $restaurants;
    }
}

$crowdAnalysis = new CrowdAnalysis($conn);
$restaurantHelper = new RestaurantHelper($conn);
?>
