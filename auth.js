const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');

// Route all requests based on ?action= query parameter (matches PHP API style)
router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'register': return handleRegister(req, res);
        case 'login': return handleLogin(req, res);
        case 'logout': return handleLogout(req, res);
        case 'user_info': return handleGetUserInfo(req, res);
        case 'get_user': return handleGetUserInfo(req, res);
        case 'update_profile': return handleUpdateProfile(req, res);
        case 'check_login': return handleCheckLogin(req, res);
        default: return res.json({ success: false, message: 'Invalid action' });
    }
});

function handleRegister(req, res) {
    const { username, email, password, phone, full_name } = req.body;

    if (!username || !email || !password || !phone || !full_name) {
        return res.json({ success: false, message: 'All fields are required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.json({ success: false, message: 'Invalid email format' });
    }

    if (password.length < 6) {
        return res.json({ success: false, message: 'Password must be at least 6 characters' });
    }

    // Check if user exists
    const existing = db.prepare('SELECT user_id FROM users WHERE username = ? OR email = ?').get(username, email);
    if (existing) {
        return res.json({ success: false, message: 'Username or email already exists' });
    }

    // Hash password and insert
    const hashedPassword = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (username, email, password, phone, full_name) VALUES (?, ?, ?, ?, ?)').run(username, email, hashedPassword, phone, full_name);

    // Create health profile
    db.prepare("INSERT INTO health_profiles (user_id, health_mode) VALUES (?, 'normal')").run(result.lastInsertRowid);

    res.json({ success: true, message: 'Registration successful' });
}

function handleLogin(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.json({ success: false, message: 'Email and password are required' });
    }

    const user = db.prepare('SELECT user_id, username, email, password FROM users WHERE email = ?').get(email);
    if (!user) {
        return res.json({ success: false, message: 'User not found' });
    }

    if (!bcrypt.compareSync(password, user.password)) {
        return res.json({ success: false, message: 'Invalid password' });
    }

    // Set session
    req.session.user_id = user.user_id;
    req.session.username = user.username;
    req.session.email = user.email;

    res.json({
        success: true,
        message: 'Login successful',
        user_id: user.user_id,
        username: user.username
    });
}

function handleLogout(req, res) {
    req.session.destroy();
    res.json({ success: true, message: 'Logged out successfully' });
}

function handleGetUserInfo(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const user = db.prepare('SELECT user_id, username, email, phone, full_name, address, preferred_language FROM users WHERE user_id = ?').get(userId);
    if (!user) return res.json({ success: false, message: 'User not found' });

    res.json({ success: true, message: 'User info', data: user });
}

function handleUpdateProfile(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const { full_name, phone, address, preferred_language } = req.body;
    db.prepare('UPDATE users SET full_name = ?, phone = ?, address = ?, preferred_language = ? WHERE user_id = ?')
        .run(full_name || '', phone || '', address || '', preferred_language || 'en', userId);

    res.json({ success: true, message: 'Profile updated successfully' });
}

function handleCheckLogin(req, res) {
    if (req.session.user_id) {
        res.json({ success: true, logged_in: true, user_id: req.session.user_id, username: req.session.username });
    } else {
        res.json({ success: true, logged_in: false });
    }
}

module.exports = router;
