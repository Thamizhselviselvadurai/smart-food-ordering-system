const express = require('express');
const router = express.Router();
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'get': return handleGet(req, res);
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handleGet(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const notifications = [];

    // 1. Previously ordered food suggestions
    const reorderItems = db.prepare(`
        SELECT m.item_id, m.item_name, m.price, r.name as restaurant_name, r.restaurant_id, eh.order_count, eh.last_ordered_at
        FROM eating_habits eh
        JOIN menu_items m ON eh.item_id = m.item_id
        JOIN restaurants r ON m.restaurant_id = r.restaurant_id
        WHERE eh.user_id = ? ORDER BY eh.last_ordered_at DESC LIMIT 3
    `).all(userId);

    reorderItems.forEach(row => {
        notifications.push({
            type: 'reorder',
            title: 'Order again?',
            message: `You loved ${row.item_name} from ${row.restaurant_name}! Order it again?`,
            data: row
        });
    });

    // 2. Time-based suggestions
    const hour = new Date().getHours();
    if (hour >= 7 && hour < 10) {
        notifications.push({ type: 'suggestion', title: 'Good Morning!', message: 'Start your day with a healthy breakfast!', data: null });
    } else if (hour >= 12 && hour < 14) {
        notifications.push({ type: 'suggestion', title: 'Lunch Time!', message: "Check out today's lunch specials.", data: null });
    } else if (hour >= 18 && hour < 21) {
        notifications.push({ type: 'suggestion', title: 'Dinner Time!', message: 'Browse our dinner menu for tonight.', data: null });
    }

    // 3. Offers
    notifications.push({
        type: 'offer',
        title: 'Special Offer!',
        message: 'Get 15% off on orders above Rs.500. Use code: FOOD15',
        data: { code: 'FOOD15', discount: 15 }
    });

    res.json({ success: true, message: 'Notifications', data: notifications });
}

module.exports = router;
