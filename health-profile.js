const express = require('express');
const router = express.Router();
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'get': return handleGet(req, res);
        case 'update': return handleUpdate(req, res);
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handleGet(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const profile = db.prepare('SELECT * FROM health_profiles WHERE user_id = ?').get(userId);
    res.json({ success: true, message: 'Health profile', data: profile || null });
}

function handleUpdate(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const { health_mode, allergies, dietary_preferences, medical_conditions } = req.body;

    // Upsert: try update first, then insert
    const existing = db.prepare('SELECT profile_id FROM health_profiles WHERE user_id = ?').get(userId);

    if (existing) {
        db.prepare('UPDATE health_profiles SET health_mode = ?, allergies = ?, dietary_preferences = ?, medical_conditions = ? WHERE user_id = ?')
            .run(health_mode || 'normal', allergies || '', dietary_preferences || '', medical_conditions || '', userId);
    } else {
        db.prepare('INSERT INTO health_profiles (user_id, health_mode, allergies, dietary_preferences, medical_conditions) VALUES (?, ?, ?, ?, ?)')
            .run(userId, health_mode || 'normal', allergies || '', dietary_preferences || '', medical_conditions || '');
    }

    res.json({ success: true, message: 'Health profile updated' });
}

module.exports = router;
