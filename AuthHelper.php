<?php
// Authentication Helper Functions

require_once __DIR__ . '/../config/db.php';

class AuthHelper {
    private $conn;
    
    public function __construct($connection) {
        $this->conn = $connection;
    }
    
    // User Registration
    public function register($username, $email, $password, $phone, $full_name) {
        // Validate inputs
        if (empty($username) || empty($email) || empty($password) || empty($phone) || empty($full_name)) {
            return ['success' => false, 'message' => 'All fields are required'];
        }
        
        if (!validateEmail($email)) {
            return ['success' => false, 'message' => 'Invalid email format'];
        }
        
        if (strlen($password) < 6) {
            return ['success' => false, 'message' => 'Password must be at least 6 characters'];
        }
        
        // Check if username or email already exists
        $check_query = "SELECT user_id FROM users WHERE username = ? OR email = ?";
        $check_stmt = $this->conn->prepare($check_query);
        $check_stmt->bind_param("ss", $username, $email);
        $check_stmt->execute();
        $result = $check_stmt->get_result();
        
        if ($result->num_rows > 0) {
            return ['success' => false, 'message' => 'Username or email already exists'];
        }
        
        // Hash password
        $hashed_password = hashPassword($password);
        
        // Insert new user
        $insert_query = "INSERT INTO users (username, email, password, phone, full_name) VALUES (?, ?, ?, ?, ?)";
        $insert_stmt = $this->conn->prepare($insert_query);
        $insert_stmt->bind_param("sssss", $username, $email, $hashed_password, $phone, $full_name);
        
        if ($insert_stmt->execute()) {
            $user_id = $insert_stmt->insert_id;
            
            // Create health profile for new user
            $health_query = "INSERT INTO health_profiles (user_id, health_mode) VALUES (?, 'normal')";
            $health_stmt = $this->conn->prepare($health_query);
            $health_stmt->bind_param("i", $user_id);
            $health_stmt->execute();
            
            return ['success' => true, 'message' => 'Registration successful'];
        } else {
            return ['success' => false, 'message' => 'Registration failed: ' . $this->conn->error];
        }
    }
    
    // User Login
    public function login($email, $password) {
        if (empty($email) || empty($password)) {
            return ['success' => false, 'message' => 'Email and password are required'];
        }
        
        $query = "SELECT user_id, username, email, password FROM users WHERE email = ?";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("s", $email);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 1) {
            $user = $result->fetch_assoc();
            
            if (verifyPassword($password, $user['password'])) {
                setUserSession($user['user_id'], $user['username'], $user['email']);
                return [
                    'success' => true,
                    'message' => 'Login successful',
                    'user_id' => $user['user_id'],
                    'username' => $user['username']
                ];
            } else {
                return ['success' => false, 'message' => 'Invalid password'];
            }
        } else {
            return ['success' => false, 'message' => 'User not found'];
        }
    }
    
    // Get user info
    public function getUserInfo($user_id) {
        $query = "SELECT user_id, username, email, phone, full_name, address, preferred_language FROM users WHERE user_id = ?";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        
        return $result->num_rows === 1 ? $result->fetch_assoc() : null;
    }
    
    // Update user info
    public function updateUserInfo($user_id, $full_name, $phone, $address, $preferred_language = 'en') {
        $query = "UPDATE users SET full_name = ?, phone = ?, address = ?, preferred_language = ? WHERE user_id = ?";
        $stmt = $this->conn->prepare($query);
        $stmt->bind_param("ssssi", $full_name, $phone, $address, $preferred_language, $user_id);
        
        if ($stmt->execute()) {
            return ['success' => true, 'message' => 'Profile updated successfully'];
        } else {
            return ['success' => false, 'message' => 'Update failed'];
        }
    }
}

// Instantiate and make available globally
$auth = new AuthHelper($conn);
?>
