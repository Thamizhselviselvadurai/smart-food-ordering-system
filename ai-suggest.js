const express = require('express');
const router = express.Router();
const db = require('../db');

router.all('/', (req, res) => {
    const action = req.query.action || '';

    switch (action) {
        case 'smart_search': return handleSmartSearch(req, res);
        case 'mood': return handleMood(req, res);
        case 'budget': return handleBudget(req, res);
        case 'weather': return handleWeather(req, res);
        case 'health_mode': return handleHealthMode(req, res);
        case 'combos': return handleCombos(req, res);
        case 'eating_habits': return handleEatingHabits(req, res);
        case 'personalized': return handlePersonalized(req, res);
        default: return res.json({ success: false, message: 'Unknown action' });
    }
});

// ============================================
// SMART SEARCH - Natural language food search
// Understands: "weight loss food", "high protein",
// "cheap vegetarian", "spicy Indian", etc.
// ============================================
function handleSmartSearch(req, res) {
    const query = (req.query.q || '').toLowerCase().trim();
    if (!query) return res.json({ success: false, message: 'Please enter a search term' });

    // Keyword-to-filter mapping
    const keywords = {
        health: {
            'weight loss': { health_category: 'healthy', max_calories: 300 },
            'diet': { health_category: 'healthy', max_calories: 350 },
            'low calorie': { health_category: 'healthy', max_calories: 300 },
            'slim': { health_category: 'healthy', max_calories: 300 },
            'light': { health_category: 'light', max_calories: 300 },
            'healthy': { health_category: 'healthy' },
            'nutritious': { health_category: 'healthy' },
            'protein': { health_category: 'healthy' },
            'gym': { health_category: 'balanced', min_calories: 300 },
            'muscle': { health_category: 'balanced', min_calories: 300 },
            'workout': { health_category: 'balanced', min_calories: 300 },
            'fitness': { health_category: 'balanced' },
            'energy': { health_category: 'balanced', min_calories: 300 },
            'energetic': { health_category: 'balanced', min_calories: 300 },
            'junk': { health_category: 'junk' },
            'comfort': { health_category: 'junk' },
            'cheat': { health_category: 'junk' },
            'balanced': { health_category: 'balanced' },
            'diabetic': { health_category: 'healthy', max_calories: 350 },
            'sick': { health_category: 'healthy', max_calories: 250 },
        },
        dietary: {
            'vegetarian': { is_vegetarian: 1 },
            'veg': { is_vegetarian: 1 },
            'plant': { is_vegetarian: 1 },
            'non-veg': { is_vegetarian: 0 },
            'non veg': { is_vegetarian: 0 },
            'meat': { is_vegetarian: 0 },
            'chicken': { is_vegetarian: 0 },
        },
        taste: {
            'spicy': { is_spicy: 1 },
            'hot food': { is_spicy: 1 },
            'mild': { is_spicy: 0 },
        },
        price: {
            'cheap': { max_price: 150 },
            'budget': { max_price: 150 },
            'affordable': { max_price: 200 },
            'premium': { min_price: 300 },
            'expensive': { min_price: 300 },
        },
        weather: {
            'summer': { weather_suitable: 'hot' },
            'winter': { weather_suitable: 'cold' },
            'rainy': { weather_suitable: 'rainy' },
            'monsoon': { weather_suitable: 'rainy' },
        }
    };

    // Parse the query to extract filters
    const filters = { conditions: [], params: [], searchTerms: [] };
    let matchedDescription = '';
    let matchedKeywords = [];

    // Check each keyword category
    for (const [category, mappings] of Object.entries(keywords)) {
        for (const [keyword, filter] of Object.entries(mappings)) {
            if (query.includes(keyword)) {
                matchedKeywords.push(keyword);
                for (const [field, value] of Object.entries(filter)) {
                    if (field === 'health_category') {
                        filters.conditions.push('m.health_category = ?');
                        filters.params.push(value);
                    } else if (field === 'max_calories') {
                        filters.conditions.push('m.calories <= ?');
                        filters.params.push(value);
                    } else if (field === 'min_calories') {
                        filters.conditions.push('m.calories >= ?');
                        filters.params.push(value);
                    } else if (field === 'is_vegetarian') {
                        filters.conditions.push('m.is_vegetarian = ?');
                        filters.params.push(value);
                    } else if (field === 'is_spicy') {
                        filters.conditions.push('m.is_spicy = ?');
                        filters.params.push(value);
                    } else if (field === 'max_price') {
                        filters.conditions.push('m.price <= ?');
                        filters.params.push(value);
                    } else if (field === 'min_price') {
                        filters.conditions.push('m.price >= ?');
                        filters.params.push(value);
                    } else if (field === 'weather_suitable') {
                        filters.conditions.push('m.weather_suitable = ?');
                        filters.params.push(value);
                    }
                }
                break; // Only match one keyword per category
            }
        }
    }

    // Only add text search if no keyword filters matched (otherwise keywords handle it)
    if (matchedKeywords.length === 0) {
        const textSearch = query.replace(/\b(food|foods|meal|meals|dish|dishes|for|me|and|the|best|good|some|find|show|get|suggest|recommendation)\b/g, '').trim();
        if (textSearch) {
            const searchPattern = '%' + textSearch + '%';
            filters.conditions.push('(m.item_name LIKE ? OR m.category LIKE ? OR m.description LIKE ? OR r.cuisine_type LIKE ?)');
            filters.params.push(searchPattern, searchPattern, searchPattern, searchPattern);
        }
    }

    // Build the query
    let sql = `
        SELECT m.item_id, m.item_name, m.description, m.price, m.category,
               m.health_category, m.calories, m.is_vegetarian, m.is_spicy,
               m.weather_suitable, m.image_url,
               r.name as restaurant_name, r.restaurant_id, r.cuisine_type
        FROM menu_items m
        JOIN restaurants r ON m.restaurant_id = r.restaurant_id
        WHERE m.is_available = 1
    `;

    if (filters.conditions.length > 0) {
        sql += ' AND ' + filters.conditions.join(' AND ');
    }

    sql += ' ORDER BY m.item_name ASC LIMIT 20';

    let items = db.prepare(sql).all(...filters.params);

    // If keyword filters returned nothing, fall back to pure text search
    if (items.length === 0 && matchedKeywords.length > 0) {
        const fallbackPattern = '%' + query + '%';
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.description, m.price, m.category,
                   m.health_category, m.calories, m.is_vegetarian, m.is_spicy,
                   m.weather_suitable, m.image_url,
                   r.name as restaurant_name, r.restaurant_id, r.cuisine_type
            FROM menu_items m
            JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1
            AND (m.item_name LIKE ? OR m.category LIKE ? OR m.description LIKE ? OR r.cuisine_type LIKE ?)
            ORDER BY m.item_name ASC LIMIT 20
        `).all(fallbackPattern, fallbackPattern, fallbackPattern, fallbackPattern);
    }

    // If still nothing, return all items sorted by relevance
    if (items.length === 0) {
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.description, m.price, m.category,
                   m.health_category, m.calories, m.is_vegetarian, m.is_spicy,
                   m.weather_suitable, m.image_url,
                   r.name as restaurant_name, r.restaurant_id, r.cuisine_type
            FROM menu_items m
            JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1
            ORDER BY RANDOM() LIMIT 12
        `).all();
        matchedDescription = `No exact matches for "${query}". Here are some popular items:`;
    }

    // Generate a smart description
    if (!matchedDescription) {
        if (matchedKeywords.length > 0) {
            matchedDescription = `Showing ${items.length} result(s) for "${query}"`;
        } else {
            matchedDescription = `Found ${items.length} item(s) matching "${query}"`;
        }
    }

    // Generate health tip based on query
    let healthTip = '';
    if (query.includes('weight loss') || query.includes('diet')) {
        healthTip = 'Tip: Choose items under 300 calories and pair with water or fresh juice for best results!';
    } else if (query.includes('gym') || query.includes('protein') || query.includes('muscle')) {
        healthTip = 'Tip: High-protein meals help with muscle recovery. Look for bowls and grilled items!';
    } else if (query.includes('sick') || query.includes('light')) {
        healthTip = 'Tip: Soups and light meals are easy to digest. Stay hydrated!';
    } else if (query.includes('diabetic')) {
        healthTip = 'Tip: Opt for low-sugar, high-fiber meals. Avoid sweetened beverages.';
    }

    res.json({
        success: true,
        data: {
            query,
            description: matchedDescription,
            health_tip: healthTip,
            matched_keywords: matchedKeywords,
            total: items.length,
            items
        }
    });
}

// ============================================
// MOOD-BASED SUGGESTIONS
// ============================================
function handleMood(req, res) {
    const mood = req.query.mood || 'happy';

    const moodConfig = {
        tired: { description: "You seem tired! Let's energize you.", food_type: 'energetic', categories: ['Bowl', 'Main Course', 'Burger'], health: ['balanced', 'healthy'] },
        stressed: { description: 'Comfort food for stressful times!', food_type: 'comfort', categories: ['Pizza', 'Burger', 'Curry'], health: ['junk', 'balanced'] },
        sick: { description: 'Get well soon! Light & healthy food.', food_type: 'light', categories: ['Soup', 'Bowl', 'Beverage'], health: ['healthy', 'light'] },
        happy: { description: "Let's celebrate with yummy food!", food_type: 'celebration', categories: ['Pizza', 'Sushi', 'Burger'], health: ['balanced', 'junk'] },
        hungry: { description: "Very hungry? Let's get something filling!", food_type: 'filling', categories: ['Main Course', 'Burger', 'Pizza', 'Curry'], health: ['balanced', 'junk'] }
    };

    const config = moodConfig[mood] || moodConfig.happy;

    // Get items matching mood categories
    const placeholders = config.health.map(() => '?').join(',');
    const items = db.prepare(`
        SELECT m.item_id, m.item_name, m.description, m.price, m.category,
               m.health_category, m.calories, m.is_vegetarian, m.is_spicy, m.image_url,
               r.name, r.restaurant_id
        FROM menu_items m
        JOIN restaurants r ON m.restaurant_id = r.restaurant_id
        WHERE m.is_available = 1 AND m.health_category IN (${placeholders})
        ORDER BY RANDOM() LIMIT 8
    `).all(...config.health);

    res.json({
        success: true,
        data: {
            description: config.description,
            food_type: config.food_type,
            categories: config.categories,
            items
        }
    });
}

// ============================================
// BUDGET-BASED SUGGESTIONS
// ============================================
function handleBudget(req, res) {
    const budget = parseInt(req.query.budget) || 300;
    let suggestion;

    if (budget <= 100) suggestion = 'Budget-friendly options available!';
    else if (budget <= 300) suggestion = 'Good value meals in your budget!';
    else suggestion = 'Premium dining options for you!';

    const items = db.prepare(`
        SELECT m.item_id, m.item_name, m.description, m.price, m.category,
               m.health_category, m.calories, m.is_vegetarian, m.image_url,
               r.name, r.restaurant_id
        FROM menu_items m
        JOIN restaurants r ON m.restaurant_id = r.restaurant_id
        WHERE m.price <= ? AND m.is_available = 1
        ORDER BY m.price ASC LIMIT 12
    `).all(budget);

    res.json({
        success: true,
        data: { budget, suggestion, max_price: budget, items }
    });
}

// ============================================
// WEATHER-BASED SUGGESTIONS
// ============================================
function handleWeather(req, res) {
    const weather = req.query.weather || 'normal';
    const weatherEmojis = { hot: 'Stay cool!', cold: 'Warm up!', rainy: 'Cozy treats!', normal: 'Popular picks!' };

    let items;
    if (weather === 'normal') {
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.price, m.category, m.calories, m.health_category, m.image_url,
                   r.name, r.restaurant_id
            FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1 ORDER BY RANDOM() LIMIT 8
        `).all();
    } else {
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.price, m.category, m.calories, m.health_category, m.image_url,
                   r.name, r.restaurant_id
            FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1 AND (m.weather_suitable = ? OR m.weather_suitable = 'any')
            ORDER BY RANDOM() LIMIT 8
        `).all(weather);
    }

    res.json({
        success: true,
        data: {
            weather,
            suggestion: `${weatherEmojis[weather] || 'Great picks'} Perfect for ${weather} weather!`,
            items
        }
    });
}

// ============================================
// HEALTH MODE SUGGESTIONS
// ============================================
function handleHealthMode(req, res) {
    const userId = req.session.user_id;
    const healthMode = req.query.health_mode || 'normal';

    const config = {
        weight_loss: { health_category: 'healthy', max_calories: 400 },
        gym_diet: { health_category: 'balanced', max_calories: 600 },
        sick_mode: { health_category: 'healthy', max_calories: 300 },
        diabetic_friendly: { health_category: 'healthy', max_calories: 350 },
        normal: { health_category: '', max_calories: 999999 }
    };

    const params = config[healthMode] || config.normal;

    // Update health profile if logged in
    if (userId) {
        db.prepare('UPDATE health_profiles SET health_mode = ? WHERE user_id = ?').run(healthMode, userId);
    }

    let items;
    if (!params.health_category) {
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.price, m.health_category, m.calories, m.image_url,
                   r.name, r.restaurant_id
            FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1 ORDER BY m.price ASC LIMIT 8
        `).all();
    } else {
        items = db.prepare(`
            SELECT m.item_id, m.item_name, m.price, m.health_category, m.calories, m.image_url,
                   r.name, r.restaurant_id
            FROM menu_items m JOIN restaurants r ON m.restaurant_id = r.restaurant_id
            WHERE m.is_available = 1 AND m.health_category = ? AND m.calories <= ?
            ORDER BY m.calories ASC LIMIT 8
        `).all(params.health_category, params.max_calories);
    }

    const label = healthMode.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    res.json({
        success: true,
        data: { health_mode: healthMode, suggestion: `${label} items perfect for you!`, items }
    });
}

// ============================================
// COMBO SUGGESTIONS
// ============================================
function handleCombos(req, res) {
    const restaurantId = parseInt(req.query.restaurant_id) || 0;
    const itemId = parseInt(req.query.item_id) || 0;

    if (!restaurantId) return res.json({ success: false, message: 'restaurant_id required' });

    let combos;
    if (itemId) {
        combos = db.prepare(`
            SELECT cs.*, m1.item_name as base_item, m1.price as base_price,
                   m2.item_name as suggested_item, m2.price as suggested_price
            FROM combo_suggestions cs
            JOIN menu_items m1 ON cs.base_item_id = m1.item_id
            JOIN menu_items m2 ON cs.suggested_item_id = m2.item_id
            WHERE cs.restaurant_id = ? AND cs.base_item_id = ?
        `).all(restaurantId, itemId);
    } else {
        combos = db.prepare(`
            SELECT cs.*, m1.item_name as base_item, m1.price as base_price,
                   m2.item_name as suggested_item, m2.price as suggested_price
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

// ============================================
// EATING HABITS ANALYSIS
// ============================================
function handleEatingHabits(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const rows = db.prepare(`
        SELECT m.health_category, COUNT(eh.habit_id) as order_frequency
        FROM eating_habits eh JOIN menu_items m ON eh.item_id = m.item_id
        WHERE eh.user_id = ? GROUP BY m.health_category ORDER BY order_frequency DESC
    `).all(userId);

    const topItems = db.prepare(`
        SELECT m.item_name, eh.order_count
        FROM eating_habits eh JOIN menu_items m ON eh.item_id = m.item_id
        WHERE eh.user_id = ? ORDER BY eh.order_count DESC LIMIT 5
    `).all(userId);

    const analysis = { total_orders: 0, junk_food_count: 0, healthy_food_count: 0, junk_percentage: 0, healthy_percentage: 0 };

    rows.forEach(row => {
        analysis.total_orders += row.order_frequency;
        if (row.health_category === 'junk') analysis.junk_food_count += row.order_frequency;
        else if (row.health_category === 'healthy') analysis.healthy_food_count += row.order_frequency;
    });

    if (analysis.total_orders > 0) {
        analysis.junk_percentage = Math.round((analysis.junk_food_count / analysis.total_orders) * 100);
        analysis.healthy_percentage = Math.round((analysis.healthy_food_count / analysis.total_orders) * 100);
    }

    const insights = [];
    if (analysis.junk_percentage > 70) {
        insights.push('You frequently order junk food. Try more healthy options!');
        insights.push('Consider choosing items from the Healthy Bowls restaurant.');
    } else if (analysis.junk_percentage > 40) {
        insights.push('Good balance! Keep maintaining healthy choices.');
    } else {
        insights.push('Excellent! You have very healthy eating habits!');
    }

    res.json({ success: true, data: { analysis, top_items: topItems, insights } });
}

// ============================================
// PERSONALIZED RECOMMENDATIONS
// ============================================
function handlePersonalized(req, res) {
    const userId = req.session.user_id;
    if (!userId) return res.json({ success: false, message: 'Not logged in' });

    const favorites = db.prepare(`
        SELECT m.item_id, m.item_name, m.price, m.health_category, m.image_url,
               r.name, r.restaurant_id, eh.order_count
        FROM eating_habits eh
        JOIN menu_items m ON eh.item_id = m.item_id
        JOIN restaurants r ON m.restaurant_id = r.restaurant_id
        WHERE eh.user_id = ? ORDER BY eh.order_count DESC, eh.last_ordered_at DESC LIMIT 5
    `).all(userId);

    res.json({ success: true, data: { recent_favorites: favorites, suggestion: 'Based on your ordering history' } });
}

module.exports = router;
