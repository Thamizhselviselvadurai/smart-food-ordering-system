// ============================================
// AI.JS - AI / Smart Features Module
// ============================================

// Mood emoji map
const moodEmojis = {
    tired: '😴',
    stressed: '😰',
    sick: '🤒',
    happy: '😊',
    hungry: '🤤'
};

// ===== Mood-Based Suggestions =====
async function getMoodSuggestions(mood) {
    showLoading();
    const result = await apiCall(`ai_suggest.php?action=mood&mood=${mood}`);
    hideLoading();

    if (result.success) {
        renderAISuggestions(result.data, `${moodEmojis[mood] || '🍽️'} ${result.data.description}`);
    } else {
        showToast('Could not get suggestions', 'error');
    }
}

// ===== Budget-Based Suggestions =====
async function getBudgetSuggestions(budget) {
    if (!budget || budget <= 0) {
        showToast('Please enter a valid budget', 'error');
        return;
    }

    showLoading();
    const result = await apiCall(`ai_suggest.php?action=budget&budget=${budget}`);
    hideLoading();

    if (result.success) {
        renderBudgetSuggestions(result.data);
    } else {
        showToast('Could not get suggestions', 'error');
    }
}

// ===== Weather-Based Suggestions =====
async function getWeatherSuggestions(weather) {
    showLoading();
    const result = await apiCall(`ai_suggest.php?action=weather&weather=${weather}`);
    hideLoading();

    if (result.success) {
        const weatherEmojis = { hot: '☀️', cold: '❄️', rainy: '🌧️', normal: '🌤️' };
        renderAISuggestions(result.data, `${weatherEmojis[weather] || '🌤️'} ${result.data.suggestion}`);
    } else {
        showToast('Could not get suggestions', 'error');
    }
}

// ===== Health Mode Suggestions =====
async function getHealthModeSuggestions(mode) {
    showLoading();
    const result = await apiCall(`ai_suggest.php?action=health_mode&health_mode=${mode}`);
    hideLoading();

    if (result.success) {
        const modeEmojis = {
            weight_loss: '⚖️', gym_diet: '💪',
            sick_mode: '🏥', diabetic_friendly: '💚', normal: '🍽️'
        };
        renderAISuggestions(result.data, `${modeEmojis[mode] || '🍽️'} ${result.data.suggestion}`);
    } else {
        showToast('Could not get suggestions', 'error');
    }
}

// ===== Combo Suggestions =====
async function getComboSuggestions(restaurantId, itemId) {
    const result = await apiCall(`ai_suggest.php?action=combos&restaurant_id=${restaurantId}&item_id=${itemId || ''}`);

    if (result.success && result.data && result.data.length > 0) {
        renderComboSuggestions(result.data);
    }
}

// ===== Eating Habits Analysis =====
async function getEatingHabitsAnalysis() {
    if (!isLoggedIn()) return;
    const result = await apiCall('ai_suggest.php?action=eating_habits');
    if (result.success) renderEatingHabits(result.data);
}

// ===== Personalized Suggestions =====
async function getPersonalizedSuggestions() {
    if (!isLoggedIn()) return;
    const result = await apiCall('ai_suggest.php?action=personalized');
    if (result.success) renderPersonalized(result.data);
}

// ===== Helper: Add to cart from suggestion cards =====
async function handleAddToCart(itemId, restaurantId) {
    if (!isLoggedIn()) {
        showToast('Please login first to add items', 'error');
        return;
    }
    const result = await apiCall('cart.php?action=add', 'POST', {
        item_id: itemId, restaurant_id: restaurantId, quantity: 1
    });
    if (result.success) {
        showToast('Added to cart!', 'success');
        updateCartBadge();
    } else {
        showToast(result.message || 'Could not add to cart', 'error');
    }
}

// ===== Render: AI Suggestion Cards =====
function renderAISuggestions(data, title) {
    const container = document.getElementById('ai-suggestions');
    if (!container) return;

    const items = data.items || [];
    let html = `
    <div class="ai-suggestion-panel">
        <div class="ai-panel-header">
            <h3 class="ai-title">${title}</h3>
            <button class="btn btn-outline btn-sm" onclick="document.getElementById('ai-suggestions').innerHTML=''">Close</button>
        </div>
        <div class="ai-cards-grid">`;

    if (items.length === 0) {
        html += '<p class="no-results">No suggestions found. Try a different option!</p>';
    } else {
        items.forEach(item => {
            html += buildFoodCard(item);
        });
    }

    html += '</div></div>';
    container.innerHTML = html;
    container.scrollIntoView({ behavior: 'smooth' });
}

// Shared card builder used by all render functions
function buildFoodCard(item) {
    const foodEmojis = {
        'Curry': '🍛', 'Pizza': '🍕', 'Burger': '🍔', 'Sushi': '🍣',
        'Soup': '🍲', 'Bowl': '🥗', 'Beverage': '🥤', 'Starter': '🥘',
        'Snack': '🍟', 'Side': '🍟', 'Main Course': '🍲'
    };
    const emoji = foodEmojis[item.category] || '🍽️';

    return `
    <div class="ai-card">
        <div class="ai-card-img">
            ${item.image_url
                ? `<img src="${item.image_url}" alt="${item.item_name}" onerror="this.outerHTML='<span class=ai-card-emoji>${emoji}</span>'">`
                : `<span class="ai-card-emoji">${emoji}</span>`}
        </div>
        <div class="ai-card-body">
            <h4>${item.item_name}</h4>
            <p class="ai-card-restaurant">${item.name || ''}</p>
            <div class="ai-card-badges">
                ${item.calories ? `<span class="calorie-badge">${item.calories} cal</span>` : ''}
                ${item.health_category ? `<span class="health-badge health-${item.health_category}">${item.health_category}</span>` : ''}
            </div>
        </div>
        <div class="ai-card-footer">
            <span class="ai-card-price">${formatPrice(item.price)}</span>
            <button class="btn btn-primary btn-sm" onclick="handleAddToCart(${item.item_id}, ${item.restaurant_id})">
                Add to Cart
            </button>
        </div>
    </div>`;
}

// ===== Render: Budget Suggestions =====
function renderBudgetSuggestions(data) {
    const container = document.getElementById('ai-suggestions');
    if (!container) return;

    const items = data.items || [];
    let html = `
    <div class="ai-suggestion-panel budget-panel">
        <div class="ai-panel-header">
            <h3 class="ai-title">💰 ${data.suggestion}</h3>
            <button class="btn btn-outline btn-sm" onclick="document.getElementById('ai-suggestions').innerHTML=''">Close</button>
        </div>
        <p class="budget-info">Your budget: ${formatPrice(data.budget)}</p>
        <div class="ai-cards-grid">`;

    items.forEach(item => { html += buildFoodCard(item); });

    html += '</div></div>';
    container.innerHTML = html;
    container.scrollIntoView({ behavior: 'smooth' });
}

// ===== Render: Combo Suggestions =====
function renderComboSuggestions(combos) {
    const container = document.getElementById('combo-suggestions');
    if (!container) return;

    let html = '<h3 class="section-title">🎁 Smart Combo Deals</h3><div class="combo-grid">';

    combos.forEach(combo => {
        const totalPrice = parseFloat(combo.base_price) + parseFloat(combo.suggested_price);
        const savings = parseFloat(combo.total_savings);
        html += `
        <div class="combo-card">
            <h4>${combo.combo_name}</h4>
            <p>${combo.combo_description || ''}</p>
            <div class="combo-items">
                <span>${combo.base_item}</span> + <span>${combo.suggested_item}</span>
            </div>
            <div class="combo-pricing">
                <span class="combo-total">${formatPrice(totalPrice - savings)}</span>
                <span class="combo-original">${formatPrice(totalPrice)}</span>
                <span class="combo-discount">${combo.discount_percentage}% OFF</span>
            </div>
        </div>`;
    });

    html += '</div>';
    container.innerHTML = html;
}

// ===== Render: Eating Habits Analysis =====
function renderEatingHabits(data) {
    const container = document.getElementById('eating-habits');
    if (!container) return;

    const analysis = data.analysis || {};
    const topItems = data.top_items || [];
    const insights = data.insights || [];

    let html = `
    <div class="habits-panel">
        <h3 class="section-title">📊 Your Eating Habits</h3>
        <div class="habits-stats">
            <div class="stat-card"><span class="stat-number">${analysis.total_orders || 0}</span><span class="stat-label">Total Orders</span></div>
            <div class="stat-card"><span class="stat-number">${analysis.junk_percentage || 0}%</span><span class="stat-label">Junk Food</span></div>
            <div class="stat-card"><span class="stat-number">${analysis.healthy_percentage || 0}%</span><span class="stat-label">Healthy Food</span></div>
        </div>`;

    if (topItems.length > 0) {
        html += '<h4>Most Ordered Items</h4><ul class="top-items-list">';
        topItems.forEach(item => { html += `<li>${item.item_name} - ordered ${item.order_count} times</li>`; });
        html += '</ul>';
    }

    if (insights.length > 0) {
        html += '<div class="insights-list">';
        insights.forEach(insight => { html += `<div class="insight-card"><span class="insight-icon">💡</span> ${insight}</div>`; });
        html += '</div>';
    }

    html += '</div>';
    container.innerHTML = html;
}

// ===== Render: Personalized Recommendations =====
function renderPersonalized(data) {
    const container = document.getElementById('personalized-suggestions');
    if (!container) return;

    const favorites = data.recent_favorites || [];
    if (favorites.length === 0) {
        container.innerHTML = '<p>Order more to get personalized recommendations!</p>';
        return;
    }

    let html = `
    <div class="personalized-panel">
        <h3 class="section-title">⭐ ${data.suggestion}</h3>
        <div class="ai-cards-grid">`;

    favorites.forEach(item => { html += buildFoodCard(item); });

    html += '</div></div>';
    container.innerHTML = html;
}
