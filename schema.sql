-- Advanced Online Food Ordering System Database Schema
-- Import this file in phpMyAdmin to create the database

CREATE DATABASE IF NOT EXISTS food_ordering_system;
USE food_ordering_system;

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    address TEXT,
    profile_picture VARCHAR(255),
    preferred_language VARCHAR(10) DEFAULT 'en',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- RESTAURANTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS restaurants (
    restaurant_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(150) NOT NULL,
    location VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    description TEXT,
    price_range ENUM('low', 'average', 'high') DEFAULT 'average',
    rating DECIMAL(3, 2) DEFAULT 0,
    cuisine_type VARCHAR(100),
    opening_time TIME,
    closing_time TIME,
    image_url VARCHAR(255),
    is_open BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- MENU ITEMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS menu_items (
    item_id INT PRIMARY KEY AUTO_INCREMENT,
    restaurant_id INT NOT NULL,
    item_name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    category VARCHAR(50),
    health_category VARCHAR(50), -- 'healthy', 'junk', 'balanced', 'light'
    calories INT,
    is_vegetarian BOOLEAN DEFAULT FALSE,
    is_spicy BOOLEAN DEFAULT FALSE,
    is_available BOOLEAN DEFAULT TRUE,
    image_url VARCHAR(255),
    weather_suitable VARCHAR(50), -- 'hot', 'cold', 'rainy', 'any'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

-- ============================================
-- ORDERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    restaurant_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    order_status ENUM('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled') DEFAULT 'pending',
    order_type ENUM('delivery', 'dine_in', 'pickup') DEFAULT 'delivery',
    delivery_address TEXT,
    estimated_delivery_time INT, -- in minutes
    special_instructions TEXT,
    ordered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    delivered_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_order_status (order_status)
);

-- ============================================
-- ORDER ITEMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS order_items (
    order_item_id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    item_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    price DECIMAL(10, 2) NOT NULL,
    special_instructions TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE
);

-- ============================================
-- CART TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS cart (
    cart_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    item_id INT NOT NULL,
    restaurant_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    UNIQUE KEY unique_cart (user_id, item_id)
);

-- ============================================
-- TABLE BOOKINGS
-- ============================================
CREATE TABLE IF NOT EXISTS table_bookings (
    booking_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    restaurant_id INT NOT NULL,
    booking_date DATE NOT NULL,
    booking_time TIME NOT NULL,
    number_of_people INT NOT NULL,
    table_name VARCHAR(50),
    special_requests TEXT,
    booking_status ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

-- ============================================
-- HEALTH PROFILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS health_profiles (
    profile_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL UNIQUE,
    health_mode ENUM('weight_loss', 'gym_diet', 'sick_mode', 'diabetic_friendly', 'normal') DEFAULT 'normal',
    allergies TEXT,
    dietary_preferences TEXT, -- vegetarian, vegan, etc.
    medical_conditions TEXT,
    current_mood VARCHAR(100), -- 'happy', 'tired', 'stressed', 'sick', etc.
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ============================================
-- EATING HABITS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS eating_habits (
    habit_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    item_id INT NOT NULL,
    restaurant_id INT NOT NULL,
    order_count INT DEFAULT 0,
    last_ordered_at TIMESTAMP,
    category_preference VARCHAR(100),
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

-- ============================================
-- CROWD DATA TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS crowd_data (
    crowd_id INT PRIMARY KEY AUTO_INCREMENT,
    restaurant_id INT NOT NULL,
    date_time DATETIME NOT NULL,
    crowdiness_level ENUM('empty', 'light', 'moderate', 'busy', 'very_busy') DEFAULT 'light',
    estimated_wait_time INT, -- in minutes
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    INDEX idx_restaurant_datetime (restaurant_id, date_time)
);

-- ============================================
-- COMBO SUGGESTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS combo_suggestions (
    combo_id INT PRIMARY KEY AUTO_INCREMENT,
    restaurant_id INT NOT NULL,
    combo_name VARCHAR(150) NOT NULL,
    combo_description TEXT,
    base_item_id INT NOT NULL,
    suggested_item_id INT NOT NULL,
    discount_percentage DECIMAL(5, 2) DEFAULT 0,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
    FOREIGN KEY (base_item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE,
    FOREIGN KEY (suggested_item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE
);

-- ============================================
-- GROUP ORDERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS group_orders (
    group_order_id INT PRIMARY KEY AUTO_INCREMENT,
    creator_id INT NOT NULL,
    restaurant_id INT NOT NULL,
    group_name VARCHAR(150) NOT NULL,
    group_code VARCHAR(10) UNIQUE NOT NULL,
    total_members INT DEFAULT 1,
    total_amount DECIMAL(10, 2) DEFAULT 0,
    order_status ENUM('creating', 'active', 'closed', 'ordered', 'delivered') DEFAULT 'creating',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (creator_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
);

-- ============================================
-- GROUP ORDER MEMBERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS group_order_members (
    member_id INT PRIMARY KEY AUTO_INCREMENT,
    group_order_id INT NOT NULL,
    user_id INT NOT NULL,
    member_total DECIMAL(10, 2) DEFAULT 0,
    share_percentage DECIMAL(5, 2) DEFAULT 0,
    payment_status ENUM('pending', 'paid') DEFAULT 'pending',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_order_id) REFERENCES group_orders(group_order_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ============================================
-- GROUP ORDER ITEMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS group_order_items (
    group_item_id INT PRIMARY KEY AUTO_INCREMENT,
    group_order_id INT NOT NULL,
    user_id INT NOT NULL,
    item_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (group_order_id) REFERENCES group_orders(group_order_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE
);

-- ============================================
-- SAMPLE DATA INSERTION
-- ============================================

-- Insert sample users
INSERT INTO users (username, email, password, phone, full_name, address) VALUES
('john_user', 'john@example.com', SHA2('password123', 256), '9876543210', 'John Doe', '123 Main St'),
('jane_user', 'jane@example.com', SHA2('password456', 256), '9876543211', 'Jane Smith', '456 Oak Ave'),
('raj_user', 'raj@example.com', SHA2('password789', 256), '9876543212', 'Raj Kumar', '789 Pine Rd');

-- Insert sample restaurants
INSERT INTO restaurants (name, location, latitude, longitude, description, price_range, cuisine_type, opening_time, closing_time) VALUES
('Taste of India', 'Downtown', 40.7128, -74.0060, 'Authentic Indian cuisine', 'average', 'Indian', '10:00:00', '23:00:00'),
('Pizza Palace', 'Midtown', 40.7580, -73.9855, 'Fresh Italian pizzas', 'low', 'Italian', '11:00:00', '24:00:00'),
('Burger Bliss', 'Uptown', 40.7831, -73.9712, 'Premium burgers', 'high', 'American', '12:00:00', '22:00:00'),
('Sushi Station', 'Waterfront', 40.7061, -74.0088, 'Fresh Japanese sushi', 'high', 'Japanese', '12:00:00', '23:00:00'),
('Healthy Bowls', 'East Side', 40.7489, -73.9680, 'Nutritious meal bowls', 'average', 'Health Food', '08:00:00', '20:00:00');

-- Insert sample menu items for Taste of India
INSERT INTO menu_items (restaurant_id, item_name, description, price, category, health_category, calories, is_vegetarian, is_spicy, weather_suitable) VALUES
(1, 'Butter Chicken', 'Creamy tomato-based chicken curry', 250.00, 'Curry', 'balanced', 350, FALSE, TRUE, 'cold'),
(1, 'Paneer Tikka', 'Grilled cottage cheese with spices', 180.00, 'Starter', 'healthy', 200, TRUE, FALSE, 'any'),
(1, 'Biryani', 'Fragrant rice and meat dish', 300.00, 'Main Course', 'balanced', 450, FALSE, FALSE, 'any'),
(1, 'Samosa', 'Fried pastry with filling', 50.00, 'Snack', 'junk', 120, TRUE, FALSE, 'cold');

-- Insert sample menu items for Pizza Palace
INSERT INTO menu_items (restaurant_id, item_name, description, price, category, health_category, calories, is_vegetarian, is_spicy, weather_suitable) VALUES
(2, 'Margherita Pizza', 'Classic cheese pizza', 200.00, 'Pizza', 'balanced', 300, TRUE, FALSE, 'any'),
(2, 'Pepperoni Pizza', 'Pizza with pepperoni toppings', 250.00, 'Pizza', 'balanced', 400, FALSE, FALSE, 'any'),
(2, 'Garlic Bread', 'Crispy garlic bread', 100.00, 'Starter', 'balanced', 150, TRUE, FALSE, 'any'),
(2, 'Coca Cola', 'Cold beverage', 50.00, 'Beverage', 'junk', 140, TRUE, FALSE, 'hot');

-- Insert sample menu items for Burger Bliss
INSERT INTO menu_items (restaurant_id, item_name, description, price, category, health_category, calories, is_vegetarian, is_spicy, weather_suitable) VALUES
(3, 'Beef Burger', 'Juicy beef patty burger', 350.00, 'Burger', 'junk', 500, FALSE, FALSE, 'cold'),
(3, 'Veggie Burger', 'Plant-based burger', 300.00, 'Burger', 'healthy', 350, TRUE, FALSE, 'cold'),
(3, 'Fries', 'Crispy french fries', 120.00, 'Side', 'junk', 250, TRUE, FALSE, 'any'),
(3, 'Shake', 'Chocolate milkshake', 150.00, 'Beverage', 'balanced', 350, TRUE, FALSE, 'hot');

-- Insert sample menu items for Sushi Station
INSERT INTO menu_items (restaurant_id, item_name, description, price, category, health_category, calories, is_vegetarian, is_spicy, weather_suitable) VALUES
(4, 'California Roll', 'Crab and avocado sushi', 400.00, 'Sushi', 'healthy', 220, FALSE, FALSE, 'any'),
(4, 'Vegan Roll', 'Vegetable sushi', 350.00, 'Sushi', 'healthy', 180, TRUE, FALSE, 'any'),
(4, 'Miso Soup', 'Traditional soy soup', 150.00, 'Soup', 'healthy', 100, TRUE, FALSE, 'cold');

-- Insert sample menu items for Healthy Bowls
INSERT INTO menu_items (restaurant_id, item_name, description, price, category, health_category, calories, is_vegetarian, is_spicy, weather_suitable) VALUES
(5, 'Quinoa Bowl', 'Nutritious quinoa with veggies', 280.00, 'Bowl', 'healthy', 350, TRUE, FALSE, 'any'),
(5, 'Protein Bowl', 'Chicken with brown rice', 320.00, 'Bowl', 'healthy', 400, FALSE, FALSE, 'any'),
(5, 'Fresh Juice', 'Orange juice', 80.00, 'Beverage', 'healthy', 120, TRUE, FALSE, 'hot');

-- Insert sample health profiles
INSERT INTO health_profiles (user_id, health_mode, allergies, dietary_preferences) VALUES
(1, 'gym_diet', 'None', 'High protein'),
(2, 'weight_loss', 'Peanuts', 'Low calorie'),
(3, 'sick_mode', 'Dairy', 'Light and easy to digest');

-- Insert combo suggestions
INSERT INTO combo_suggestions (restaurant_id, combo_name, combo_description, base_item_id, suggested_item_id, discount_percentage) VALUES
(1, 'Butter Chicken Combo', 'Butter Chicken + Naan + Coke', 1, 4, 10.00),
(2, 'Pizza Combo', 'Pizza + Garlic Bread + Coke', 5, 7, 15.00),
(3, 'Burger Combo', 'Burger + Fries + Shake', 9, 11, 12.00);

-- Insert crowd data samples
INSERT INTO crowd_data (restaurant_id, date_time, crowdiness_level, estimated_wait_time) VALUES
(1, NOW(), 'moderate', 20),
(2, NOW(), 'busy', 30),
(3, NOW(), 'light', 10),
(4, NOW(), 'moderate', 15),
(5, NOW(), 'light', 5);
