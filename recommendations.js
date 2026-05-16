const express = require('express');
const router = express.Router();
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'mood_based': return handleMoodBased(req, res);
        case 'budget_based': return handleBudgetBased(req, res);
        case 'weather_based': return handleWeatherBased(req, res);
        case 'health_mode': return handleHealthMode(req, res);
        case 'combo_suggestions': return handleComboSuggestions(req, res);
        case 'personalized': return handlePersonalized(req, res);
        case 'eating_analysis': return handleEatingAnalysis(req, res);
        default: return res.json({ success: false, message: 'Unknown action' });
    }
});

function handleMoodBased(req, res) {
    const mood = req.query.mood || 'happy';

    const recommendations = {
        tired: { food_type: 'energetic', description: "You seem tired! Let's energize you.", categories: ['Protein Bowl', 'Biryani', 'Burger'], avoid: 'heavy, heavy_spicy' },
        stressed: { food_type: 'comfort', description: 'Comfort food for stressful times!', categories: ['Pizza', 'Burger', 'Butter Chicken'], avoid: 'spicy' },
        sick: { food_type: 'light', description: 'Get well soon! Light & healthy food recommended.', categories: ['Soup', 'Salad', 'Healthy Bowls'], avoid: 'spicy, oily' },
        happy: { food_type: 'celebration', description: "Let's celebrate with yummy food!", categories: ['Pizza', 'Sushi', 'Burger'], avoid: 'none' },
        hungry: { food_type: 'filling', description: "Very hungry? Let's get something filling!", categories: ['Biryani', 'Burger', 'Pizza'], avoid: 'light' }
    };

    res.json({ success: true, data: recommendations[mood] || recommendations.happy });
}

function handleBudgetBased(req, res) {
    const budget = parseInt(req.query.budget) || 300;
    let maxPrice, suggestion;

    if (budget <= 100) { maxPrice = 100; suggestion = 'Budget-friendly options available!'; }
    else if (budget <= 300) { maxPrice = 300; suggestion = 'Good value meals in your budget!'; }
    else { maxPrice = 999999; suggestion = 'Premium dining options available!'; }

    const items = db.prepare(`
        SELECT m.item_id, m.item_name, m.price, m.category, r.name, r.restaurant_id
        FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
        WHERE m.price <= ? AND m.is_available = 1 LIMIT 10
    `).all(maxPrice);

    res.json({ success: true, data: { budget, suggestion, max_price: maxPrice, items } });
}

function handleWeatherBased(req, res) {
    const weather = req.query.weather || 'normal';
    const validWeather = ['hot', 'cold', 'rainy', 'normal'];
    if (!validWeather.includes(weather)) {
        return res.json({ success: false, message: 'Invalid weather condition' });
    }

    let items;
    if (weather === 'normal') {
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.price, m.category, r.name, r.restaurant_id
            FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1 ORDER BY RANDOM() LIMIT 8
        `).all();
    } else {
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.price, m.category, r.name, r.restaurant_id
            FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1 AND m.weather_suitable = ?
            LIMIT 8
        `).all(weather);
    }

    res.json({ success: true, data: { weather, suggestion: `Perfect for ${weather} weather!`, items } });
}

function handleHealthMode(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const healthMode = req.query.health_mode || 'normal';
    const validModes = ['weight_loss', 'gym_diet', 'sick_mode', 'diabetic_friendly', 'normal'];
    if (!validModes.includes(healthMode)) {
        return res.json({ success: false, message: 'Invalid health mode' });
    }

    // Update user's health mode
    db.prepare('UPDATE health_profiles SET health_mode = ? WHERE user_id = ?').run(healthMode, userId);

    const healthCategories = {
        weight_loss: { health_category: 'healthy', max_calories: 400 },
        gym_diet: { health_category: 'balanced', max_calories: 600 },
        sick_mode: { health_category: 'light', max_calories: 300 },
        diabetic_friendly: { health_category: 'healthy', max_calories: 350 },
        normal: { health_category: '', max_calories: 999999 }
    };

    const params = healthCategories[healthMode] || healthCategories.normal;
    let items;

    if (!params.health_category) {
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.price, m.health_category, r.name, r.restaurant_id
            FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1 ORDER BY m.price ASC LIMIT 8
        `).all();
    } else {
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.price, m.health_category, m.calories, r.name, r.restaurant_id
            FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1 AND m.health_category = ? AND m.calories <= ?
            ORDER BY m.price ASC LIMIT 8
        `).all(params.health_category, params.max_calories);
    }

    const suggestion = healthMode.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) + ' items perfect for you!';
    res.json({ success: true, data: { health_mode: healthMode, suggestion, items } });
}

function handleComboSuggestions(req, res) {
    const restaurantId = parseInt(req.query.restaurant_id) || 0;
    const itemId = parseInt(req.query.item_id) || 0;

    if (!restaurantId) return res.json({ success: false, message: 'restaurant_id required' });

    let combos;
    if (itemId) {
        combos = db.prepare(`
            SELECT cs.combo_id, cs.combo_name, cs.combo_description,
                   m1.item_name as base_item, m1.price as base_price,
                   m2.item_name as suggested_item, m2.price as suggested_price,
                   cs.discount_percentage
            FROM combo_suggestions cs
            JOIN menu_items m1 ON cs.base_item_id = m1.item_id
            JOIN menu_items m2 ON cs.suggested_item_id = m2.item_id
            WHERE cs.restaurant_id = ? AND cs.base_item_id = ?
        `).all(restaurantId, itemId);
    } else {
        combos = db.prepare(`
            SELECT cs.combo_id, cs.combo_name, cs.combo_description,
                   m1.item_name as base_item, m1.price as base_price,
                   m2.item_name as suggested_item, m2.price as suggested_price,
                   cs.discount_percentage
            FROM combo_suggestions cs
            JOIN menu_items m1 ON cs.base_item_id = m1.item_id
            JOIN menu_items m2 ON cs.suggested_item_id = m2.item_id
            WHERE cs.restaurant_id = ? LIMIT 5
        `).all(restaurantId);
    }

    combos.forEach(c => {
        c.total_savings = (c.base_price + c.suggested_price) * c.discount_percentage / 100;
    });

    res.json({ success: true, data: combos });
}

function handlePersonalized(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const habits = db.prepare(`
        SELECT m.item_id, m.item_name, m.price, m.health_category, r.name, r.restaurant_id, eh.order_count
        FROM eating_habits eh
        JOIN menu_items m ON eh.item_id = m.item_id
        JOIN restaurants r ON m.restaurant_id = r.restaurant_id
        WHERE eh.user_id = ?
        ORDER BY eh.order_count DESC, eh.last_ordered_at DESC LIMIT 5
    `).all(userId);

    res.json({ success: true, data: { recent_favorites: habits, suggestion: 'Based on your ordering history' } });
}

function handleEatingAnalysis(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const rows = db.prepare(`
        SELECT m.health_category, COUNT(eh.habit_id) as order_frequency
        FROM eating_habits eh
        JOIN menu_items m ON eh.item_id = m.item_id
        WHERE eh.user_id = ?
        GROUP BY m.health_category
        ORDER BY order_frequency DESC
    `).all(userId);

    const analysis = {
        junk_food_count: 0,
        healthy_food_count: 0,
        total_orders: 0,
        insights: [],
        recommendation: 'Keep it balanced!'
    };

    rows.forEach(row => {
        analysis.total_orders += row.order_frequency;
        if (row.health_category === 'junk') analysis.junk_food_count += row.order_frequency;
        else if (row.health_category === 'healthy') analysis.healthy_food_count += row.order_frequency;
    });

    if (analysis.total_orders > 0) {
        const junkPct = (analysis.junk_food_count / analysis.total_orders) * 100;
        if (junkPct > 70) {
            analysis.recommendation = 'You frequently order junk food. Try more healthy options!';
            analysis.insights.push('Consider choosing items from the Healthy Bowls restaurant');
            analysis.insights.push('Try clicking "Sick Mode" to see light and healthy options');
        } else if (junkPct > 40) {
            analysis.recommendation = 'Good balance! Keep maintaining healthy choices.';
        } else {
            analysis.recommendation = 'Excellent! You have a very healthy eating habit!';
        }
    }

    res.json({ success: true, data: analysis });
}

module.exports = router;
