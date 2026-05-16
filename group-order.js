const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'create': return handleCreate(req, res);
        case 'join': return handleJoin(req, res);
        case 'add_item': return handleAddItem(req, res);
        case 'details': return handleDetails(req, res);
        case 'close': return handleClose(req, res);
        case 'split_bill': return handleSplitBill(req, res);
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handleCreate(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const { restaurant_id, group_name } = req.body;
    const restId = parseInt(restaurant_id) || 0;
    const groupCode = crypto.randomBytes(3).toString('hex').toUpperCase();

    const result = db.prepare('INSERT INTO group_orders (creator_id, restaurant_id, group_name, group_code) VALUES (?, ?, ?, ?)').run(userId, restId, group_name || 'My Group', groupCode);
    const groupOrderId = result.lastInsertRowid;

    // Add creator as first member
    db.prepare('INSERT INTO group_order_members (group_order_id, user_id) VALUES (?, ?)').run(groupOrderId, userId);

    res.json({ success: true, message: 'Group order created', data: { group_order_id: groupOrderId, group_code: groupCode } });
}

function handleJoin(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const { group_code } = req.body;
    const group = db.prepare('SELECT group_order_id, order_status FROM group_orders WHERE group_code = ?').get(group_code || '');

    if (!group) return res.json({ success: false, message: 'Group not found' });
    if (group.order_status === 'closed' || group.order_status === 'ordered') {
        return res.json({ success: false, message: 'This group order is already closed' });
    }

    // Check if already a member
    const existing = db.prepare('SELECT member_id FROM group_order_members WHERE group_order_id = ? AND user_id = ?').get(group.group_order_id, userId);
    if (existing) {
        return res.json({ success: true, message: 'Already a member', data: { group_order_id: group.group_order_id } });
    }

    db.prepare('INSERT INTO group_order_members (group_order_id, user_id) VALUES (?, ?)').run(group.group_order_id, userId);
    db.prepare('UPDATE group_orders SET total_members = total_members + 1 WHERE group_order_id = ?').run(group.group_order_id);

    res.json({ success: true, message: 'Joined group order', data: { group_order_id: group.group_order_id } });
}

function handleAddItem(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const { group_order_id, item_id, quantity } = req.body;
    const groupId = parseInt(group_order_id) || 0;
    const itemId = parseInt(item_id) || 0;
    const qty = parseInt(quantity) || 1;

    const item = db.prepare('SELECT price FROM menu_items WHERE item_id = ?').get(itemId);
    if (!item) return res.json({ success: false, message: 'Item not found' });

    db.prepare('INSERT INTO group_order_items (group_order_id, user_id, item_id, quantity, price) VALUES (?, ?, ?, ?, ?)').run(groupId, userId, itemId, qty, item.price);

    const itemTotal = item.price * qty;
    db.prepare('UPDATE group_orders SET total_amount = total_amount + ? WHERE group_order_id = ?').run(itemTotal, groupId);
    db.prepare('UPDATE group_order_members SET member_total = member_total + ? WHERE group_order_id = ? AND user_id = ?').run(itemTotal, groupId, userId);

    res.json({ success: true, message: 'Item added to group order' });
}

function handleDetails(req, res) {
    const groupId = parseInt(req.query.group_order_id) || 0;
    if (!groupId) return res.json({ success: false, message: 'Group order ID required' });

    const group = db.prepare(`
        SELECT go.*, r.name as restaurant_name
        FROM group_orders go JOIN restaurants r ON go.restaurant_id = r.restaurant_id
        WHERE go.group_order_id = ?
    `).get(groupId);

    if (!group) return res.json({ success: false, message: 'Group order not found' });

    const members = db.prepare(`
        SELECT gom.*, u.username
        FROM group_order_members gom JOIN users u ON gom.user_id = u.user_id
        WHERE gom.group_order_id = ?
    `).all(groupId);

    members.forEach(member => {
        member.items = db.prepare(`
            SELECT goi.*, m.item_name
            FROM group_order_items goi JOIN menu_items m ON goi.item_id = m.item_id
            WHERE goi.group_order_id = ? AND goi.user_id = ?
        `).all(groupId, member.user_id);
    });

    group.members = members;
    res.json({ success: true, message: 'Group order details', data: group });
}

function handleClose(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const groupId = parseInt(req.body.group_order_id) || 0;
    const result = db.prepare("UPDATE group_orders SET order_status = 'ordered' WHERE group_order_id = ? AND creator_id = ?").run(groupId, userId);

    if (result.changes > 0) {
        res.json({ success: true, message: 'Group order finalized' });
    } else {
        res.json({ success: false, message: 'Only the creator can finalize' });
    }
}

function handleSplitBill(req, res) {
    const groupId = parseInt(req.query.group_order_id) || 0;

    const group = db.prepare('SELECT total_amount FROM group_orders WHERE group_order_id = ?').get(groupId);
    if (!group) return res.json({ success: false, message: 'Group not found' });

    const members = db.prepare(`
        SELECT gom.user_id, gom.member_total, gom.payment_status, u.username
        FROM group_order_members gom JOIN users u ON gom.user_id = u.user_id
        WHERE gom.group_order_id = ?
    `).all(groupId);

    res.json({ success: true, message: 'Split bill', data: { total_amount: group.total_amount, members } });
}

module.exports = router;
