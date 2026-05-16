const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '..', 'database', 'food_ordering.db');
const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ============================================
// CREATE TABLES (SQLite-compatible schema)
// ============================================
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        phone TEXT NOT NULL,
        full_name TEXT NOT NULL,
        address TEXT,
        profile_picture TEXT,
        preferred_language TEXT DEFAULT 'en',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS restaurants (
        restaurant_id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        location TEXT NOT NULL,
        latitude REAL,
        longitude REAL,
        description TEXT,
        price_range TEXT DEFAULT 'average' CHECK(price_range IN ('low', 'average', 'high')),
        rating REAL DEFAULT 0,
        cuisine_type TEXT,
        opening_time TEXT,
        closing_time TEXT,
        image_url TEXT,
        is_open INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS menu_items (
        item_id INTEGER PRIMARY KEY AUTOINCREMENT,
        restaurant_id INTEGER NOT NULL,
        item_name TEXT NOT NULL,
        description TEXT,
        price REAL NOT NULL,
        category TEXT,
        health_category TEXT,
        calories INTEGER,
        is_vegetarian INTEGER DEFAULT 0,
        is_spicy INTEGER DEFAULT 0,
        is_available INTEGER DEFAULT 1,
        image_url TEXT,
        weather_suitable TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
        order_id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        restaurant_id INTEGER NOT NULL,
        total_amount REAL NOT NULL,
        order_status TEXT DEFAULT 'pending' CHECK(order_status IN ('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
        order_type TEXT DEFAULT 'delivery' CHECK(order_type IN ('delivery', 'dine_in', 'pickup')),
        delivery_address TEXT,
        estimated_delivery_time INTEGER,
        special_instructions TEXT,
        ordered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        delivered_at DATETIME,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
        order_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        item_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        price REAL NOT NULL,
        special_instructions TEXT,
        FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
        FOREIGN KEY (item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart (
        cart_id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        item_id INTEGER NOT NULL,
        restaurant_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE,
        FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
        UNIQUE(user_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS table_bookings (
        booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        restaurant_id INTEGER NOT NULL,
        booking_date TEXT NOT NULL,
        booking_time TEXT NOT NULL,
        number_of_people INTEGER NOT NULL,
        table_name TEXT,
        special_requests TEXT,
        booking_status TEXT DEFAULT 'pending' CHECK(booking_status IN ('pending', 'confirmed', 'cancelled', 'completed')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS health_profiles (
        profile_id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        health_mode TEXT DEFAULT 'normal' CHECK(health_mode IN ('weight_loss', 'gym_diet', 'sick_mode', 'diabetic_friendly', 'normal')),
        allergies TEXT,
        dietary_preferences TEXT,
        medical_conditions TEXT,
        current_mood TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS eating_habits (
        habit_id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        item_id INTEGER NOT NULL,
        restaurant_id INTEGER NOT NULL,
        order_count INTEGER DEFAULT 0,
        last_ordered_at DATETIME,
        category_preference TEXT,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE,
        FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS crowd_data (
        crowd_id INTEGER PRIMARY KEY AUTOINCREMENT,
        restaurant_id INTEGER NOT NULL,
        date_time DATETIME NOT NULL,
        crowdiness_level TEXT DEFAULT 'light' CHECK(crowdiness_level IN ('empty', 'light', 'moderate', 'busy', 'very_busy')),
        estimated_wait_time INTEGER,
        FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS combo_suggestions (
        combo_id INTEGER PRIMARY KEY AUTOINCREMENT,
        restaurant_id INTEGER NOT NULL,
        combo_name TEXT NOT NULL,
        combo_description TEXT,
        base_item_id INTEGER NOT NULL,
        suggested_item_id INTEGER NOT NULL,
        discount_percentage REAL DEFAULT 0,
        FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
        FOREIGN KEY (base_item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE,
        FOREIGN KEY (suggested_item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS group_orders (
        group_order_id INTEGER PRIMARY KEY AUTOINCREMENT,
        creator_id INTEGER NOT NULL,
        restaurant_id INTEGER NOT NULL,
        group_name TEXT NOT NULL,
        group_code TEXT UNIQUE NOT NULL,
        total_members INTEGER DEFAULT 1,
        total_amount REAL DEFAULT 0,
        order_status TEXT DEFAULT 'creating' CHECK(order_status IN ('creating', 'active', 'closed', 'ordered', 'delivered')),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (creator_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (restaurant_id) REFERENCES restaurants(restaurant_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS group_order_members (
        member_id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_order_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        member_total REAL DEFAULT 0,
        share_percentage REAL DEFAULT 0,
        payment_status TEXT DEFAULT 'pending' CHECK(payment_status IN ('pending', 'paid')),
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (group_order_id) REFERENCES group_orders(group_order_id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS group_order_items (
        group_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_order_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        item_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        price REAL NOT NULL,
        FOREIGN KEY (group_order_id) REFERENCES group_orders(group_order_id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
        FOREIGN KEY (item_id) REFERENCES menu_items(item_id) ON DELETE CASCADE
    );
`);

// ============================================
// INSERT SAMPLE DATA (only if tables are empty)
// ============================================
function seedDatabase() {
    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    if (userCount > 0) return; // Already seeded

    console.log('Seeding database with sample data...');

    // Sample users (passwords hashed with bcrypt)
    const hashedPassword = bcrypt.hashSync('password123', 10);
    const insertUser = db.prepare('INSERT INTO users (username, email, password, phone, full_name, address) VALUES (?, ?, ?, ?, ?, ?)');
    insertUser.run('john_user', 'john@example.com', hashedPassword, '9876543210', 'John Doe', '123 Main St');
    insertUser.run('jane_user', 'jane@example.com', hashedPassword, '9876543211', 'Jane Smith', '456 Oak Ave');
    insertUser.run('raj_user', 'raj@example.com', hashedPassword, '9876543212', 'Raj Kumar', '789 Pine Rd');

    // Sample restaurants (with image_url)
    const insertRestaurant = db.prepare('INSERT INTO restaurants (name, location, latitude, longitude, description, price_range, cuisine_type, opening_time, closing_time, image_url, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    insertRestaurant.run('Taste of India', 'Downtown, Manhattan', 40.7128, -74.0060, 'Authentic Indian cuisine with traditional spices and flavors', 'average', 'Indian', '10:00:00', '23:00:00', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=400&fit=crop', 4.3);
    insertRestaurant.run('Pizza Palace', 'Midtown, Manhattan', 40.7580, -73.9855, 'Wood-fired Italian pizzas made with imported ingredients', 'low', 'Italian', '11:00:00', '24:00:00', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&h=400&fit=crop', 4.1);
    insertRestaurant.run('Burger Bliss', 'Uptown, Manhattan', 40.7831, -73.9712, 'Premium gourmet burgers with fresh ingredients', 'high', 'American', '12:00:00', '22:00:00', 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=600&h=400&fit=crop', 4.5);
    insertRestaurant.run('Sushi Station', 'Waterfront, Brooklyn', 40.7061, -74.0088, 'Fresh Japanese sushi and authentic ramen', 'high', 'Japanese', '12:00:00', '23:00:00', 'https://images.unsplash.com/photo-1579027989536-b7b1f875659b?w=600&h=400&fit=crop', 4.6);
    insertRestaurant.run('Healthy Bowls', 'East Side, Manhattan', 40.7489, -73.9680, 'Nutritious superfood bowls and fresh smoothies', 'average', 'Health Food', '08:00:00', '20:00:00', 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&h=400&fit=crop', 4.4);

    // Sample menu items (with real food image URLs from Unsplash)
    const insertMenu = db.prepare('INSERT INTO menu_items (restaurant_id, item_name, description, price, category, health_category, calories, is_vegetarian, is_spicy, weather_suitable, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');

    // Taste of India
    insertMenu.run(1, 'Butter Chicken', 'Rich & creamy tomato-based curry with tender chicken pieces', 250.00, 'Curry', 'balanced', 350, 0, 1, 'cold', 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400&h=300&fit=crop');
    insertMenu.run(1, 'Paneer Tikka', 'Smoky grilled cottage cheese marinated in aromatic spices', 180.00, 'Starter', 'healthy', 200, 1, 0, 'any', 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400&h=300&fit=crop');
    insertMenu.run(1, 'Biryani', 'Fragrant basmati rice layered with tender meat and saffron', 300.00, 'Main Course', 'balanced', 450, 0, 0, 'any', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&h=300&fit=crop');
    insertMenu.run(1, 'Samosa', 'Crispy golden pastry filled with spiced potatoes and peas', 50.00, 'Snack', 'junk', 120, 1, 0, 'cold', 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&h=300&fit=crop');

    // Pizza Palace
    insertMenu.run(2, 'Margherita Pizza', 'Classic Neapolitan pizza with fresh mozzarella and basil', 200.00, 'Pizza', 'balanced', 300, 1, 0, 'any', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400&h=300&fit=crop');
    insertMenu.run(2, 'Pepperoni Pizza', 'Loaded with premium pepperoni and stretchy mozzarella', 250.00, 'Pizza', 'balanced', 400, 0, 0, 'any', 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400&h=300&fit=crop');
    insertMenu.run(2, 'Garlic Bread', 'Toasted ciabatta with roasted garlic butter and herbs', 100.00, 'Starter', 'balanced', 150, 1, 0, 'any', 'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?w=400&h=300&fit=crop');
    insertMenu.run(2, 'Coca Cola', 'Ice-cold classic cola beverage', 50.00, 'Beverage', 'junk', 140, 1, 0, 'hot', 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&h=300&fit=crop');

    // Burger Bliss
    insertMenu.run(3, 'Beef Burger', 'Juicy Angus beef patty with caramelized onions and cheese', 350.00, 'Burger', 'junk', 500, 0, 0, 'cold', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop');
    insertMenu.run(3, 'Veggie Burger', 'Plant-based patty with avocado and fresh greens', 300.00, 'Burger', 'healthy', 350, 1, 0, 'cold', 'https://images.unsplash.com/photo-1525059696034-4967a8e1dca2?w=400&h=300&fit=crop');
    insertMenu.run(3, 'Fries', 'Hand-cut golden fries with sea salt', 120.00, 'Side', 'junk', 250, 1, 0, 'any', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&h=300&fit=crop');
    insertMenu.run(3, 'Shake', 'Thick Belgian chocolate milkshake with whipped cream', 150.00, 'Beverage', 'balanced', 350, 1, 0, 'hot', 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400&h=300&fit=crop');

    // Sushi Station
    insertMenu.run(4, 'California Roll', 'Fresh crab, creamy avocado and cucumber maki roll', 400.00, 'Sushi', 'healthy', 220, 0, 0, 'any', 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400&h=300&fit=crop');
    insertMenu.run(4, 'Vegan Roll', 'Colorful vegetable roll with mango and avocado', 350.00, 'Sushi', 'healthy', 180, 1, 0, 'any', 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?w=400&h=300&fit=crop');
    insertMenu.run(4, 'Miso Soup', 'Traditional Japanese soup with tofu and wakame seaweed', 150.00, 'Soup', 'healthy', 100, 1, 0, 'cold', 'https://images.unsplash.com/photo-1547592166-23ac45744aec?w=400&h=300&fit=crop');

    // Healthy Bowls
    insertMenu.run(5, 'Quinoa Bowl', 'Superfood quinoa bowl with roasted vegetables and tahini', 280.00, 'Bowl', 'healthy', 350, 1, 0, 'any', 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=300&fit=crop');
    insertMenu.run(5, 'Protein Bowl', 'Grilled chicken with brown rice, edamame and teriyaki', 320.00, 'Bowl', 'healthy', 400, 0, 0, 'any', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop');
    insertMenu.run(5, 'Fresh Juice', 'Cold-pressed orange and carrot juice blend', 80.00, 'Beverage', 'healthy', 120, 1, 0, 'hot', 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=400&h=300&fit=crop');

    // Health profiles
    const insertHealth = db.prepare('INSERT INTO health_profiles (user_id, health_mode, allergies, dietary_preferences) VALUES (?, ?, ?, ?)');
    insertHealth.run(1, 'gym_diet', 'None', 'High protein');
    insertHealth.run(2, 'weight_loss', 'Peanuts', 'Low calorie');
    insertHealth.run(3, 'sick_mode', 'Dairy', 'Light and easy to digest');

    // Combo suggestions
    const insertCombo = db.prepare('INSERT INTO combo_suggestions (restaurant_id, combo_name, combo_description, base_item_id, suggested_item_id, discount_percentage) VALUES (?, ?, ?, ?, ?, ?)');
    insertCombo.run(1, 'Butter Chicken Combo', 'Butter Chicken + Naan + Coke', 1, 4, 10.00);
    insertCombo.run(2, 'Pizza Combo', 'Pizza + Garlic Bread + Coke', 5, 7, 15.00);
    insertCombo.run(3, 'Burger Combo', 'Burger + Fries + Shake', 9, 11, 12.00);

    // Crowd data
    const now = new Date().toISOString();
    const insertCrowd = db.prepare('INSERT INTO crowd_data (restaurant_id, date_time, crowdiness_level, estimated_wait_time) VALUES (?, ?, ?, ?)');
    insertCrowd.run(1, now, 'moderate', 20);
    insertCrowd.run(2, now, 'busy', 30);
    insertCrowd.run(3, now, 'light', 10);
    insertCrowd.run(4, now, 'moderate', 15);
    insertCrowd.run(5, now, 'light', 5);

    console.log('Database seeded successfully!');
}

seedDatabase();

module.exports = db;
