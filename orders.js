const express = require('express');
const router = express.Router();
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'place': return handlePlaceOrder(req, res);
        case 'history':
        case 'get_history': return handleOrderHistory(req, res);
        case 'details':
        case 'get_details': return handleOrderDetails(req, res);
        case 'cancel': return handleCancelOrder(req, res);
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handlePlaceOrder(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const { delivery_address, special_instructions, order_type } = req.body;

    // Get cart items
    const cartItems = db.prepare(`
        SELECT c.*, m.price, m.item_name, m.health_category
        FROM cart c JOIN menu_items m ON c.item_id = m.item_id
        WHERE c.user_id = ?
    `).all(userId);

    if (cartItems.length === 0) return res.json({ success: false, message: 'Cart is empty' });

    let total = 0;
    let restaurantId = null;
    cartItems.forEach(item => {
        total += item.price * item.quantity;
        restaurantId = item.restaurant_id;
    });

    // Create order
    const orderResult = db.prepare(`
        INSERT INTO orders (user_id, restaurant_id, total_amount, order_type, delivery_address, special_instructions, estimated_delivery_time)
        VALUES (?, ?, ?, ?, ?, ?, 30)
    `).run(userId, restaurantId, total, order_type || 'delivery', delivery_address || '', special_instructions || '');

    const orderId = orderResult.lastInsertRowid;

    // Insert order items + update eating habits
    const insertItem = db.prepare('INSERT INTO order_items (order_id, item_id, quantity, price) VALUES (?, ?, ?, ?)');
    const upsertHabit = db.prepare(`
        INSERT INTO eating_habits (user_id, item_id, restaurant_id, order_count, last_ordered_at, category_preference)
        VALUES (?, ?, ?, 1, datetime('now'), ?)
        ON CONFLICT(habit_id) DO UPDATE SET order_count = order_count + 1, last_ordered_at = datetime('now')
    `);

    const insertTransaction = db.transaction(() => {
        for (const item of cartItems) {
            insertItem.run(orderId, item.item_id, item.quantity, item.price);
            // Try to update existing habit or insert new one
            const existingHabit = db.prepare('SELECT habit_id FROM eating_habits WHERE user_id = ? AND item_id = ?').get(userId, item.item_id);
            if (existingHabit) {
                db.prepare("UPDATE eating_habits SET order_count = order_count + 1, last_ordered_at = datetime('now') WHERE habit_id = ?").run(existingHabit.habit_id);
            } else {
                db.prepare("INSERT INTO eating_habits (user_id, item_id, restaurant_id, order_count, last_ordered_at, category_preference) VALUES (?, ?, ?, 1, datetime('now'), ?)").run(userId, item.item_id, item.restaurant_id, item.health_category || '');
            }
        }
        // Clear cart
        db.prepare('DELETE FROM cart WHERE user_id = ?').run(userId);
    });

    insertTransaction();

    res.json({ success: true, message: 'Order placed successfully', data: { order_id: orderId, total } });
}

function handleOrderHistory(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const orders = db.prepare(`
        SELECT o.*, r.name as restaurant_name
        FROM orders o JOIN restaurants r ON o.restaurant_id = r.restaurant_id
        WHERE o.user_id = ? ORDER BY o.ordered_at DESC
    `).all(userId);

    // Add items summary for each order
    const getItemsSummary = db.prepare(`
        SELECT GROUP_CONCAT(m.item_name || ' x' || oi.quantity, ', ') as items_summary
        FROM order_items oi JOIN menu_items m ON oi.item_id = m.item_id
        WHERE oi.order_id = ?
    `);

    orders.forEach(order => {
        const summary = getItemsSummary.get(order.order_id);
        order.items_summary = summary ? summary.items_summary : '';
    });

    res.json({ success: true, message: 'Order history', data: orders });
}

function handleOrderDetails(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const orderId = parseInt(req.query.order_id) || 0;

    const order = db.prepare(`
        SELECT o.*, r.name as restaurant_name
        FROM orders o JOIN restaurants r ON o.restaurant_id = r.restaurant_id
        WHERE o.order_id = ? AND o.user_id = ?
    `).get(orderId, userId);

    if (!order) return res.json({ success: false, message: 'Order not found' });

    order.items = db.prepare(`
        SELECT oi.*, m.item_name, m.category
        FROM order_items oi JOIN menu_items m ON oi.item_id = m.item_id
        WHERE oi.order_id = ?
    `).all(orderId);

    res.json({ success: true, message: 'Order details', data: order });
}

function handleCancelOrder(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const orderId = parseInt(req.body.order_id || req.query.order_id) || 0;

    const result = db.prepare("UPDATE orders SET order_status = 'cancelled' WHERE order_id = ? AND user_id = ? AND order_status IN ('pending', 'confirmed')").run(orderId, userId);

    if (result.changes > 0) {
        res.json({ success: true, message: 'Order cancelled' });
    } else {
        res.json({ success: false, message: 'Cannot cancel this order' });
    }
}

module.exports = router;
