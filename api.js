// ============================================
// API CONFIGURATION & HELPER FUNCTIONS
// ============================================

const API_BASE_URL = 'http://localhost:3000/backend/api';

// Generic API call function
async function apiCall(endpoint, method = 'GET', data = null) {
    try {
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
            credentials: 'include'
        };

        if (data && (method === 'POST' || method === 'PUT')) {
            options.body = JSON.stringify(data);
        }

        const response = await fetch(endpoint, options);
        const result = await response.json();

        return result;
    } catch (error) {
        console.error('API Error:', error);
        return { success: false, message: 'Network error: ' + error.message };
    }
}

// ============================================
// AUTHENTICATION API CALLS
// ============================================

async function register(username, email, password, phone, fullName) {
    return apiCall(
        `${API_BASE_URL}/auth.php?action=register`,
        'POST',
        { username, email, password, phone, full_name: fullName }
    );
}

async function login(email, password) {
    return apiCall(
        `${API_BASE_URL}/auth.php?action=login`,
        'POST',
        { email, password }
    );
}

async function logout() {
    return apiCall(
        `${API_BASE_URL}/auth.php?action=logout`,
        'POST'
    );
}

async function checkLogin() {
    return apiCall(`${API_BASE_URL}/auth.php?action=check_login`);
}

async function getUser() {
    return apiCall(`${API_BASE_URL}/auth.php?action=get_user`);
}

async function updateProfile(fullName, phone, address, language = 'en') {
    return apiCall(
        `${API_BASE_URL}/auth.php?action=update_profile`,
        'POST',
        { full_name: fullName, phone, address, preferred_language: language }
    );
}

// ============================================
// RESTAURANT API CALLS
// ============================================

async function getAllRestaurants() {
    return apiCall(`${API_BASE_URL}/restaurants.php?action=get_all`);
}

async function getRestaurantById(restaurantId) {
    return apiCall(`${API_BASE_URL}/restaurants.php?action=get_by_id&restaurant_id=${restaurantId}`);
}

async function searchRestaurants(searchTerm) {
    return apiCall(`${API_BASE_URL}/restaurants.php?action=search&search=${encodeURIComponent(searchTerm)}`);
}

async function getRestaurantsByPrice(priceRange) {
    return apiCall(`${API_BASE_URL}/restaurants.php?action=get_by_price&price_range=${priceRange}`);
}

async function getRestaurantMenu(restaurantId) {
    return apiCall(`${API_BASE_URL}/restaurants.php?action=get_menu&restaurant_id=${restaurantId}`);
}

async function getCrowdiness(restaurantId) {
    return apiCall(`${API_BASE_URL}/restaurants.php?action=get_crowdiness&restaurant_id=${restaurantId}`);
}

async function getBestTimeToOrder(restaurantId) {
    return apiCall(`${API_BASE_URL}/restaurants.php?action=get_best_time&restaurant_id=${restaurantId}`);
}

async function getNearbyRestaurants(latitude, longitude, distance = 5) {
    return apiCall(`${API_BASE_URL}/restaurants.php?action=get_nearby&latitude=${latitude}&longitude=${longitude}&distance=${distance}`);
}

// ============================================
// CART API CALLS
// ============================================

async function getCart() {
    return apiCall(`${API_BASE_URL}/cart.php?action=get`);
}

async function addToCart(itemId, restaurantId, quantity = 1) {
    return apiCall(
        `${API_BASE_URL}/cart.php?action=add`,
        'POST',
        { item_id: itemId, restaurant_id: restaurantId, quantity }
    );
}

async function updateCartQuantity(cartId, quantity) {
    return apiCall(
        `${API_BASE_URL}/cart.php?action=update`,
        'POST',
        { cart_id: cartId, quantity }
    );
}

async function removeFromCart(cartId) {
    return apiCall(
        `${API_BASE_URL}/cart.php?action=remove`,
        'POST',
        { cart_id: cartId }
    );
}

async function clearCart() {
    return apiCall(
        `${API_BASE_URL}/cart.php?action=clear`,
        'POST'
    );
}

async function validateCart() {
    return apiCall(`${API_BASE_URL}/cart.php?action=validate`);
}

// ============================================
// ORDER API CALLS
// ============================================

async function placeOrder(restaurantId, orderType, deliveryAddress, specialInstructions = '') {
    return apiCall(
        `${API_BASE_URL}/orders.php?action=place`,
        'POST',
        {
            restaurant_id: restaurantId,
            order_type: orderType,
            delivery_address: deliveryAddress,
            special_instructions: specialInstructions
        }
    );
}

async function getOrderHistory() {
    return apiCall(`${API_BASE_URL}/orders.php?action=get_history`);
}

async function getOrderDetails(orderId) {
    return apiCall(`${API_BASE_URL}/orders.php?action=get_details&order_id=${orderId}`);
}

// ============================================
// RECOMMENDATION API CALLS
// ============================================

async function getMoodBasedRecommendations(mood) {
    return apiCall(`${API_BASE_URL}/recommendations.php?action=mood_based&mood=${mood}`);
}

async function getBudgetBasedSuggestions(budget) {
    return apiCall(`${API_BASE_URL}/recommendations.php?action=budget_based&budget=${budget}`);
}

async function getWeatherBasedSuggestions(weather) {
    return apiCall(`${API_BASE_URL}/recommendations.php?action=weather_based&weather=${weather}`);
}

async function getHealthModeRecommendations(healthMode) {
    return apiCall(`${API_BASE_URL}/recommendations.php?action=health_mode&health_mode=${healthMode}`);
}

async function getComboSuggestions(restaurantId, itemId = null) {
    let url = `${API_BASE_URL}/recommendations.php?action=combo_suggestions&restaurant_id=${restaurantId}`;
    if (itemId) url += `&item_id=${itemId}`;
    return apiCall(url);
}

async function getPersonalizedRecommendations() {
    return apiCall(`${API_BASE_URL}/recommendations.php?action=personalized`);
}

async function getEatingAnalysis() {
    return apiCall(`${API_BASE_URL}/recommendations.php?action=eating_analysis`);
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function displayError(message, containerId = null) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error';
    errorDiv.textContent = message;
    
    if (containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            container.prepend(errorDiv);
            setTimeout(() => errorDiv.remove(), 5000);
        }
    } else {
        document.body.prepend(errorDiv);
        setTimeout(() => errorDiv.remove(), 5000);
    }
}

function displaySuccess(message, containerId = null) {
    const successDiv = document.createElement('div');
    successDiv.className = 'success';
    successDiv.textContent = message;
    
    if (containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            container.prepend(successDiv);
            setTimeout(() => successDiv.remove(), 5000);
        }
    } else {
        document.body.prepend(successDiv);
        setTimeout(() => successDiv.remove(), 5000);
    }
}

function displayInfo(message, containerId = null) {
    const infoDiv = document.createElement('div');
    infoDiv.className = 'info';
    infoDiv.textContent = message;
    
    if (containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            container.prepend(infoDiv);
            setTimeout(() => infoDiv.remove(), 5000);
        }
    } else {
        document.body.prepend(infoDiv);
        setTimeout(() => infoDiv.remove(), 5000);
    }
}

// Update cart count
async function updateCartCount() {
    const result = await getCart();
    const cartCountEl = document.getElementById('cart-count');
    if (cartCountEl && result.success) {
        cartCountEl.textContent = result.data.count;
    }
}

// Format price
function formatPrice(price) {
    return '₹' + parseFloat(price).toFixed(2);
}

// Format date
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('en-US', options);
}
