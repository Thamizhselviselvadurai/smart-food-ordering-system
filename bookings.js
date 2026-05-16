const express = require('express');
const router = express.Router();
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'create': return handleCreate(req, res);
        case 'list': return handleList(req, res);
        case 'cancel': return handleCancel(req, res);
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handleCreate(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const { restaurant_id, booking_date, booking_time, number_of_people, special_requests } = req.body;
    const restId = parseInt(restaurant_id) || 0;
    const numPeople = parseInt(number_of_people) || 1;

    if (!restId || !booking_date || !booking_time) {
        return res.json({ success: false, message: 'Restaurant, date and time are required' });
    }

    const tableName = 'Table ' + (Math.floor(Math.random() * 20) + 1);
    const result = db.prepare(
        'INSERT INTO table_bookings (user_id, restaurant_id, booking_date, booking_time, number_of_people, table_name, special_requests) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(userId, restId, booking_date, booking_time, numPeople, tableName, special_requests || '');

    res.json({ success: true, message: 'Table booked successfully', data: { booking_id: result.lastInsertRowid, table_name: tableName } });
}

function handleList(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const bookings = db.prepare(`
        SELECT b.*, r.name as restaurant_name, r.location
        FROM table_bookings b JOIN restaurants r ON b.restaurant_id = r.restaurant_id
        WHERE b.user_id = ? ORDER BY b.booking_date DESC, b.booking_time DESC
    `).all(userId);

    res.json({ success: true, message: 'Bookings list', data: bookings });
}

function handleCancel(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const bookingId = parseInt(req.body.booking_id || req.query.booking_id) || 0;
    const result = db.prepare("UPDATE table_bookings SET booking_status = 'cancelled' WHERE booking_id = ? AND user_id = ? AND booking_status = 'pending'").run(bookingId, userId);

    if (result.changes > 0) {
        res.json({ success: true, message: 'Booking cancelled' });
    } else {
        res.json({ success: false, message: 'Cannot cancel this booking' });
    }
}

module.exports = router;
