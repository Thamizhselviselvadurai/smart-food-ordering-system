const express = require('express');
const router = express.Router();
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'status': return handleStatus(req, res);
        case 'update_status': return handleUpdateStatus(req, res);
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handleStatus(req, res) {
    const userId = req.session.user_id;
    const orderId = parseInt(req.query.order_id) || 0;

    const order = db.prepare(
        'SELECT order_id, order_status, estimated_delivery_time, ordered_at, delivered_at FROM orders WHERE order_id = ? AND user_id = ?'
    ).get(orderId, userId);

    if (order) {
        res.json({ success: true, message: 'Order status', data: order });
    } else {
        res.json({ success: false, message: 'Order not found' });
    }
}

function handleUpdateStatus(req, res) {
    const { order_id, status } = req.body;
    const orderId = parseInt(order_id) || 0;
    const validStatuses = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];

    if (!validStatuses.includes(status)) {
        return res.json({ success: false, message: 'Invalid status' });
    }

    db.prepare('UPDATE orders SET order_status = ? WHERE order_id = ?').run(status, orderId);

    if (status === 'delivered') {
        db.prepare("UPDATE orders SET delivered_at = datetime('now') WHERE order_id = ?").run(orderId);
    }

    res.json({ success: true, message: 'Status updated' });
}

module.exports = router;
