const express = require('express');
const cors = require('cors');
const session = require('express-session');
const path = require('path');

// Initialize database (creates tables + seeds data)
require('./db');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(session({
    secret: 'food-ordering-secret-key-2024',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 1 day
}));

// Serve frontend static files
app.use('/css', express.static(path.join(__dirname, '..', 'frontend', 'css')));
app.use('/js', express.static(path.join(__dirname, '..', 'frontend', 'js')));
app.use('/images', express.static(path.join(__dirname, '..', 'frontend', 'images')));
app.use('/pages', express.static(path.join(__dirname, '..', 'frontend', 'pages')));

// API Routes
app.use('/backend/api/auth.php', require('./routes/auth'));
app.use('/backend/api/restaurants.php', require('./routes/restaurants'));
app.use('/backend/api/menu.php', require('./routes/menu'));
app.use('/backend/api/cart.php', require('./routes/cart'));
app.use('/backend/api/orders.php', require('./routes/orders'));
app.use('/backend/api/recommendations.php', require('./routes/recommendations'));
app.use('/backend/api/bookings.php', require('./routes/bookings'));
app.use('/backend/api/tracking.php', require('./routes/tracking'));
app.use('/backend/api/group_order.php', require('./routes/group-order'));
app.use('/backend/api/health_profile.php', require('./routes/health-profile'));
app.use('/backend/api/notifications.php', require('./routes/notifications'));
app.use('/backend/api/ai_suggest.php', require('./routes/ai-suggest'));

// Root redirects to pages/index.html so relative paths (../css, ../js) resolve correctly
app.get('/', (req, res) => {
    res.redirect('/pages/index.html');
});

app.listen(PORT, () => {
    console.log('');
    console.log('='.repeat(50));
    console.log('  Food Ordering System - Server Running!');
    console.log('='.repeat(50));
    console.log(`  URL:  http://localhost:${PORT}`);
    console.log(`  API:  http://localhost:${PORT}/backend/api/`);
    console.log('='.repeat(50));
    console.log('');
    console.log('  Sample Login Credentials:');
    console.log('  Email:    john@example.com');
    console.log('  Password: password123');
    console.log('='.repeat(50));
    console.log('');
});
