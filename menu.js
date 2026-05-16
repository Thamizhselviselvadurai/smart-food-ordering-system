const express = require('express');
const router = express.Router();
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'get': return handleGetMenu(req, res);
        case 'item': return handleGetItem(req, res);
        case 'search': return handleSearch(req, res);
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handleGetMenu(req, res) {
    const restaurantId = parseInt(req.query.restaurant_id) || 0;
    if (!restaurantId) return res.json({ success: false, message: 'Restaurant ID required' });

    const menu = db.prepare('SELECT * FROM menu_items WHERE restaurant_id = ? AND is_available = 1 ORDER BY category').all(restaurantId);
    res.json({ success: true, message: 'Menu retrieved', data: menu });
}

function handleGetItem(req, res) {
    const itemId = parseInt(req.query.item_id) || 0;
    if (!itemId) return res.json({ success: false, message: 'Item ID required' });

    const item = db.prepare(`
        SELECT m.*, r.name as restaurant_name
        FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
        WHERE m.item_id = ?
    `).get(itemId);

    if (item) {
        res.json({ success: true, message: 'Item found', data: item });
    } else {
        res.json({ success: false, message: 'Item not found' });
    }
}

function handleSearch(req, res) {
    const term = '%' + (req.query.term || '') + '%';
    const items = db.prepare(`
        SELECT m.*, r.name as restaurant_name
        FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
        WHERE m.is_available = 1 AND (m.item_name LIKE ? OR m.category LIKE ?)
        LIMIT 20
    `).all(term, term);

    res.json({ success: true, message: 'Search results', data: items });
}

module.exports = router;
