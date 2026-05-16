const express = require('express');
const router = express.Router();
const db = require('../db');

const PRICE_COLORS = { low: '#28a745', average: '#ffc107', high: '#dc3545' };

function addPriceColor(row) {
    if (row) row.price_color = PRICE_COLORS[row.price_range] || '#ffc107';
    return row;
}

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'get_all': return handleGetAll(req, res);
        case 'get':
        case 'get_by_id': return handleGetById(req, res);
        case 'search': return handleSearch(req, res);
        case 'by_price':
        case 'get_by_price': return handleByPrice(req, res);
        case 'get_menu': return handleGetMenu(req, res);
        case 'crowd':
        case 'get_crowdiness': return handleCrowd(req, res);
        case 'best_time':
        case 'get_best_time': return handleBestTime(req, res);
        case 'get_nearby': return handleNearby(req, res);
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handleGetAll(req, res) {
    const restaurants = db.prepare(`
        SELECT r.*, COUNT(m.item_id) as menu_count, AVG(cd.estimated_wait_time) as current_wait_time
        FROM restaurants r
        LEFT JOIN menu_items m ON r.restaurant_id = m.restaurant_id
        LEFT JOIN crowd_data cd ON r.restaurant_id = cd.restaurant_id
        WHERE r.is_open = 1
        GROUP BY r.restaurant_id
        ORDER BY r.rating DESC
    `).all();

    restaurants.forEach(addPriceColor);
    res.json({ success: true, message: 'Restaurants retrieved', data: restaurants });
}

function handleGetById(req, res) {
    const id = parseInt(req.query.restaurant_id) || 0;
    if (!id) return res.json({ success: false, message: 'Restaurant ID required' });

    const restaurant = db.prepare('SELECT * FROM restaurants WHERE restaurant_id = ?').get(id);
    if (!restaurant) return res.json({ success: false, message: 'Not found' });

    addPriceColor(restaurant);
    res.json({ success: true, message: 'Restaurant found', data: restaurant });
}

function handleSearch(req, res) {
    const term = '%' + (req.query.term || req.query.search || '') + '%';
    const restaurants = db.prepare(`
        SELECT r.*, COUNT(m.item_id) as menu_count
        FROM restaurants r
        LEFT JOIN menu_items m ON r.restaurant_id = m.restaurant_id
        WHERE (r.name LIKE ? OR r.cuisine_type LIKE ? OR r.location LIKE ?) AND r.is_open = 1
        GROUP BY r.restaurant_id ORDER BY r.rating DESC
    `).all(term, term, term);

    restaurants.forEach(addPriceColor);
    res.json({ success: true, message: 'Search results', data: restaurants });
}

function handleByPrice(req, res) {
    const priceRange = req.query.price_range || '';
    const restaurants = db.prepare('SELECT * FROM restaurants WHERE price_range = ? AND is_open = 1 ORDER BY rating DESC').all(priceRange);
    restaurants.forEach(addPriceColor);
    res.json({ success: true, message: 'Results', data: restaurants });
}

function handleGetMenu(req, res) {
    const id = parseInt(req.query.restaurant_id) || 0;
    if (!id) return res.json({ success: false, message: 'Restaurant ID required' });

    const menu = db.prepare('SELECT * FROM menu_items WHERE restaurant_id = ? AND is_available = 1 ORDER BY category').all(id);
    res.json({ success: true, message: 'Menu retrieved', data: menu });
}

function handleCrowd(req, res) {
    const id = parseInt(req.query.restaurant_id) || 0;
    const crowd = db.prepare('SELECT crowdiness_level, estimated_wait_time FROM crowd_data WHERE restaurant_id = ? ORDER BY date_time DESC LIMIT 1').get(id);
    res.json({ success: true, message: 'Crowd info', data: crowd || { crowdiness_level: 'light', estimated_wait_time: 10 } });
}

function handleBestTime(req, res) {
    const id = parseInt(req.query.restaurant_id) || 0;
    const bestTimes = db.prepare(`
        SELECT strftime('%H:00', date_time) as hour, crowdiness_level, AVG(estimated_wait_time) as avg_wait
        FROM crowd_data WHERE restaurant_id = ?
        GROUP BY strftime('%H:00', date_time) ORDER BY avg_wait ASC LIMIT 3
    `).all(id);

    res.json({
        success: true, message: 'Best time',
        data: { restaurant_id: id, best_times: bestTimes, suggestion: bestTimes.length === 0 ? 'Order now!' : 'Order during less busy hours for faster service' }
    });
}

function handleNearby(req, res) {
    const lat = parseFloat(req.query.latitude) || 0;
    const lon = parseFloat(req.query.longitude) || 0;
    const distance = parseInt(req.query.distance) || 5;

    // Simple distance approximation (not haversine, but good enough for demo)
    const restaurants = db.prepare('SELECT * FROM restaurants WHERE is_open = 1').all();
    const nearby = restaurants.filter(r => {
        if (!r.latitude || !r.longitude) return false;
        const d = Math.sqrt(Math.pow((r.latitude - lat) * 111, 2) + Math.pow((r.longitude - lon) * 111 * Math.cos(lat * Math.PI / 180), 2));
        r.distance = Math.round(d * 100) / 100;
        return d <= distance;
    }).sort((a, b) => a.distance - b.distance);

    nearby.forEach(addPriceColor);
    res.json({ success: true, message: 'Nearby restaurants', data: nearby });
}

module.exports = router;
