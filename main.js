// ============================================
// MAIN PAGE FUNCTIONALITY
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    // Check if user is logged in
    const loginResult = await checkLogin();
    
    if (loginResult.success && loginResult.logged_in) {
        // User is logged in - update navigation
        updateNavForLoggedInUser();
    } else {
        // User is not logged in
        updateNavForLoggedOutUser();
    }

    // Update cart count
    await updateCartCount();
}

function updateNavForLoggedInUser() {
    const authLink = document.getElementById('auth-link');
    if (authLink) {
        authLink.innerHTML = '<a href="#" onclick="logoutUser()">Logout</a>';
    }
}

function updateNavForLoggedOutUser() {
    const authLink = document.getElementById('auth-link');
    if (authLink) {
        authLink.innerHTML = '<a href="pages/login.html">Login</a>';
    }
}

function navigateTo(path) {
    window.location.href = path;
}

async function logoutUser() {
    if (confirm('Are you sure you want to logout?')) {
        const result = await logout();
        if (result.success) {
            displaySuccess('Logged out successfully');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        }
    }
}

// ============================================
// MOOD-BASED RECOMMENDATION
// ============================================

function openMoodRecommendation() {
    document.getElementById('moodModal').style.display = 'block';
}

function closeMoodModal() {
    document.getElementById('moodModal').style.display = 'none';
}

async function getMoodRecommendation(mood) {
    const resultsDiv = document.getElementById('moodResults');
    resultsDiv.innerHTML = '<div class="loading">Loading recommendations...</div>';

    const result = await getMoodBasedRecommendations(mood);

    if (result.success) {
        const data = result.data;
        let html = `
            <div class="info">
                <strong>${data.description}</strong>
            </div>
            <h3>Recommended Food Types: ${data.food_type.toUpperCase()}</h3>
            <div class="menu-cards">
        `;

        // Get menu items for recommended categories
        const allRestaurants = await getAllRestaurants();
        const recommendedItems = [];

        for (const restaurant of allRestaurants) {
            for (const category of data.categories) {
                const menu = await getRestaurantMenu(restaurant.restaurant_id);
                menu.forEach(item => {
                    if (item.category === category) {
                        recommendedItems.push({
                            ...item,
                            restaurant_name: restaurant.name
                        });
                    }
                });
                if (recommendedItems.length >= 8) break;
            }
            if (recommendedItems.length >= 8) break;
        }

        recommendedItems.slice(0, 8).forEach(item => {
            html += `
                <div class="menu-card">
                    <div class="card-content">
                        <div class="card-title">${item.item_name}</div>
                        <div class="card-desc">${item.description}</div>
                        <div><strong>Restaurant:</strong> ${item.restaurant_name}</div>
                        <div><strong>Price:</strong> ${formatPrice(item.price)}</div>
                        <button class="btn btn-success" onclick="addItemToCart(${item.item_id}, ${item.restaurant_id})">Add to Cart</button>
                    </div>
                </div>
            `;
        });

        html += '</div>';
        resultsDiv.innerHTML = html;
    } else {
        resultsDiv.innerHTML = `<div class="error">${result.message}</div>`;
    }
}

// ============================================
// BUDGET-BASED FILTER
// ============================================

function openBudgetFilter() {
    document.getElementById('budgetModal').style.display = 'block';
}

function closeBudgetModal() {
    document.getElementById('budgetModal').style.display = 'none';
}

async function getBudgetSuggestions(budget) {
    const resultsDiv = document.getElementById('budgetResults');
    resultsDiv.innerHTML = '<div class="loading">Loading suggestions...</div>';

    const result = await getBudgetBasedSuggestions(budget);

    if (result.success) {
        const data = result.data;
        let html = `
            <div class="info">
                <strong>${data.suggestion}</strong>
                <br>Budget: ${formatPrice(data.budget)} | Max Price per Item: ${formatPrice(data.max_price)}
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        `;

        data.items.forEach(item => {
            html += `
                <div class="menu-card">
                    <div class="card-content">
                        <div class="card-title">${item.item_name}</div>
                        <div class="card-desc">Restaurant: ${item.name}</div>
                        <div><strong>Price:</strong> ${formatPrice(item.price)}</div>
                        <button class="btn btn-success" onclick="addItemToCart(${item.item_id}, ${item.restaurant_id})">Add to Cart</button>
                    </div>
                </div>
            `;
        });

        html += '</div>';
        resultsDiv.innerHTML = html;
    } else {
        resultsDiv.innerHTML = `<div class="error">${result.message}</div>`;
    }
}

// ============================================
// WEATHER-BASED SUGGESTIONS
// ============================================

function openWeatherSuggestions() {
    document.getElementById('weatherModal').style.display = 'block';
}

function closeWeatherModal() {
    document.getElementById('weatherModal').style.display = 'none';
}

async function getWeatherSuggestions(weather) {
    const resultsDiv = document.getElementById('weatherResults');
    resultsDiv.innerHTML = '<div class="loading">Loading weather suggestions...</div>';

    const result = await getWeatherBasedSuggestions(weather);

    if (result.success) {
        const data = result.data;
        let html = `
            <div class="info">
                <strong>${data.suggestion}</strong>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        `;

        data.items.forEach(item => {
            html += `
                <div class="menu-card">
                    <div class="card-content">
                        <div class="card-title">${item.item_name}</div>
                        <div class="card-desc">Category: ${item.category}</div>
                        <div>Restaurant: ${item.name}</div>
                        <div><strong>Price:</strong> ${formatPrice(item.price)}</div>
                        <button class="btn btn-success" onclick="addItemToCart(${item.item_id}, ${item.restaurant_id})">Add to Cart</button>
                    </div>
                </div>
            `;
        });

        html += '</div>';
        resultsDiv.innerHTML = html;
    } else {
        resultsDiv.innerHTML = `<div class="error">${result.message}</div>`;
    }
}

// ============================================
// HEALTH MODE RECOMMENDATIONS
// ============================================

function openHealthMode() {
    document.getElementById('healthModal').style.display = 'block';
}

function closeHealthModal() {
    document.getElementById('healthModal').style.display = 'none';
}

async function getHealthRecommendations(healthMode) {
    const resultsDiv = document.getElementById('healthResults');
    resultsDiv.innerHTML = '<div class="loading">Loading health recommendations...</div>';

    const result = await getHealthModeRecommendations(healthMode);

    if (result.success) {
        const data = result.data;
        let html = `
            <div class="info">
                <strong>${data.suggestion}</strong>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        `;

        data.items.forEach(item => {
            html += `
                <div class="menu-card">
                    <div class="card-content">
                        <div class="card-title">${item.item_name}</div>
                        <div class="card-desc">
                            Category: ${item.health_category || 'N/A'}
                            ${item.calories ? `<br>Calories: ${item.calories}` : ''}
                        </div>
                        <div>Restaurant: ${item.name}</div>
                        <div><strong>Price:</strong> ${formatPrice(item.price)}</div>
                        <button class="btn btn-success" onclick="addItemToCart(${item.item_id}, ${item.restaurant_id})">Add to Cart</button>
                    </div>
                </div>
            `;
        });

        html += '</div>';
        resultsDiv.innerHTML = html;
    } else {
        resultsDiv.innerHTML = `<div class="error">${result.message}</div>`;
    }
}

// ============================================
// CART OPERATIONS
// ============================================

async function addItemToCart(itemId, restaurantId) {
    const loginResult = await checkLogin();
    
    if (!loginResult.logged_in) {
        displayError('Please login first to add items to cart');
        setTimeout(() => {
            window.location.href = 'pages/login.html';
        }, 1000);
        return;
    }

    const result = await addToCart(itemId, restaurantId, 1);
    
    if (result.success) {
        displaySuccess(result.message);
        await updateCartCount();
    } else {
        displayError(result.message);
    }
}

// ============================================
// MODAL HANDLERS
// ============================================

window.onclick = function(event) {
    const modals = ['moodModal', 'budgetModal', 'weatherModal', 'healthModal'];
    modals.forEach(modalId => {
        const modal = document.getElementById(modalId);
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });
}
