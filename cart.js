const express = require('express');
const router = express.Router();
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'get': return handleGetCart(req, res);
        case 'add': return handleAddToCart(req, res);
        case 'update': return handleUpdateCart(req, res);
        case 'remove': return handleRemoveFromCart(req, res);
        case 'clear': return handleClearCart(req, res);
        case 'validate': return handleGetCart(req, res); // validate = same as get
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handleGetCart(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const items = db.prepare(`
        SELECT c.cart_id, c.item_id, c.restaurant_id, c.quantity,
               m.item_name, m.price, m.category, m.image_url,
               r.name as restaurant_name, (m.price * c.quantity) as subtotal
        FROM cart c
        JOIN menu_items m ON c.item_id = m.item_id
        JOIN restaurants r ON c.restaurant_id = r.restaurant_id
        WHERE c.user_id = ? ORDER BY c.added_at DESC
    `).all(userId);

    let total = 0;
    items.forEach(item => { total += item.subtotal; });

    res.json({ success: true, message: 'Cart retrieved', data: { items, count: items.length, total } });
}

function handleAddToCart(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const { item_id, restaurant_id, quantity } = req.body;
    const itemId = parseInt(item_id) || 0;
    const restId = parseInt(restaurant_id) || 0;
    const qty = parseInt(quantity) || 1;

    if (!itemId || !restId) return res.json({ success: false, message: 'Item ID and Restaurant ID required' });

    // Check if item already in cart (upsert)
    const existing = db.prepare('SELECT cart_id, quantity FROM cart WHERE user_id = ? AND item_id = ?').get(userId, itemId);

    if (existing) {
        db.prepare('UPDATE cart SET quantity = ? WHERE cart_id = ?').run(existing.quantity + qty, existing.cart_id);
    } else {
        db.prepare('INSERT INTO cart (user_id, item_id, restaurant_id, quantity) VALUES (?, ?, ?, ?)').run(userId, itemId, restId, qty);
    }

    res.json({ success: true, message: 'Item added to cart' });
}

function handleUpdateCart(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const cartId = parseInt(req.body.cart_id) || 0;
    const quantity = parseInt(req.body.quantity) || 0;

    if (quantity <= 0) {
        db.prepare('DELETE FROM cart WHERE cart_id = ? AND user_id = ?').run(cartId, userId);
    } else {
        db.prepare('UPDATE cart SET quantity = ? WHERE cart_id = ? AND user_id = ?').run(quantity, cartId, userId);
    }

    res.json({ success: true, message: 'Cart updated' });
}

function handleRemoveFromCart(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const cartId = parseInt(req.query.cart_id || req.body.cart_id) || 0;
    db.prepare('DELETE FROM cart WHERE cart_id = ? AND user_id = ?').run(cartId, userId);
    res.json({ success: true, message: 'Item removed' });
}

function handleClearCart(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    db.prepare('DELETE FROM cart WHERE user_id = ?').run(userId);
    res.json({ success: true, message: 'Cart cleared' });
}

module.exports = router;
