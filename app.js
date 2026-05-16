// ============================================
// APP.JS - Main Application Module
// ============================================

const API_BASE = '../../backend/api';

// ===== API Helper =====
async function apiCall(endpoint, method = 'GET', data = null) {
    const options = {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
    };

    if (data && (method === 'POST' || method === 'PUT')) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_BASE}/${endpoint}`, options);
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('API Error:', error);
        showToast('Something went wrong. Please try again.', 'error');
        return { success: false, message: 'Network error' };
    }
}

// ===== Toast Notifications =====
function showToast(message, type = 'info') {
    // Remove existing toasts
    const existing = document.querySelector('.toast-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.innerHTML = `
        <span class="toast-message">${message}</span>
        <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
    `;
    document.body.appendChild(toast);

    // Auto-remove after 3 seconds
    setTimeout(() => {
        if (toast.parentElement) {
            toast.classList.add('toast-hide');
            setTimeout(() => toast.remove(), 300);
        }
    }, 3000);
}

// ===== Price Formatter =====
function formatPrice(amount) {
    return '₹' + parseFloat(amount).toFixed(2);
}

// ===== Loading Spinner =====
function showLoading() {
    let loader = document.getElementById('global-loader');
    if (!loader) {
        loader = document.createElement('div');
        loader.id = 'global-loader';
        loader.className = 'loading-overlay';
        loader.innerHTML = '<div class="spinner"></div>';
        document.body.appendChild(loader);
    }
    loader.style.display = 'flex';
}

function hideLoading() {
    const loader = document.getElementById('global-loader');
    if (loader) loader.style.display = 'none';
}

// ===== Auth Helpers =====
function isLoggedIn() {
    return localStorage.getItem('user_id') !== null;
}

function getCurrentUser() {
    return {
        user_id: localStorage.getItem('user_id'),
        username: localStorage.getItem('username'),
        email: localStorage.getItem('email')
    };
}

function logout() {
    apiCall('auth.php?action=logout').then(() => {
        localStorage.removeItem('user_id');
        localStorage.removeItem('username');
        localStorage.removeItem('email');
        showToast('Logged out successfully', 'success');
        window.location.href = getLoginUrl();
    });
}

// ===== Navigation =====
function updateNavigation() {
    const loggedIn = isLoggedIn();
    const loginLinks = document.querySelectorAll('.nav-login');
    const userLinks = document.querySelectorAll('.nav-user');
    const usernameDisplays = document.querySelectorAll('.nav-username');

    loginLinks.forEach(el => el.style.display = loggedIn ? 'none' : 'inline-block');
    userLinks.forEach(el => el.style.display = loggedIn ? 'inline-block' : 'none');
    usernameDisplays.forEach(el => {
        if (loggedIn) el.textContent = localStorage.getItem('username') || 'User';
    });

    // Highlight active page
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-link').forEach(link => {
        const href = link.getAttribute('href') || '';
        const linkPage = href.split('/').pop();
        if (linkPage === currentPage) {
            link.classList.add('active');
        }
    });
}

// ===== Cart Badge =====
function updateCartBadge() {
    const badge = document.querySelector('.cart-badge');
    if (!badge) return;

    if (isLoggedIn()) {
        apiCall('cart.php?action=get').then(result => {
            if (result.success && result.data) {
                const count = result.data.length;
                badge.textContent = count;
                badge.style.display = count > 0 ? 'flex' : 'none';
            }
        });
    } else {
        badge.style.display = 'none';
    }
}

// ===== Utility: Get login page URL =====
function getLoginUrl() {
    const path = window.location.pathname;
    // If we're already in /pages/, just use relative
    if (path.includes('/pages/')) {
        return 'login.html';
    }
    return '/pages/login.html';
}

// ===== Price Color Helper =====
function getPriceColor(priceRange) {
    const colors = {
        low: '#28a745',
        average: '#ffc107',
        high: '#dc3545'
    };
    return colors[priceRange] || '#ffc107';
}

// ===== Crowd Badge Helper =====
function getCrowdBadge(level) {
    const badges = {
        empty: { text: 'Empty', class: 'crowd-empty' },
        light: { text: 'Not Busy', class: 'crowd-light' },
        moderate: { text: 'Moderate', class: 'crowd-moderate' },
        busy: { text: 'Busy', class: 'crowd-busy' },
        very_busy: { text: 'Very Busy', class: 'crowd-very-busy' }
    };
    return badges[level] || badges['light'];
}

// ===== Star Rating Helper =====
function getStarRating(rating) {
    const fullStars = Math.floor(rating);
    const halfStar = rating % 1 >= 0.5;
    let stars = '';
    for (let i = 0; i < fullStars; i++) stars += '★';
    if (halfStar) stars += '☆';
    for (let i = stars.length; i < 5; i++) stars += '☆';
    return stars;
}

// ===== URL Params Helper =====
function getUrlParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}

// ===== Order Status Badge =====
function getStatusBadge(status) {
    const statusMap = {
        pending: { text: 'Pending', class: 'status-pending' },
        confirmed: { text: 'Confirmed', class: 'status-confirmed' },
        preparing: { text: 'Preparing', class: 'status-preparing' },
        out_for_delivery: { text: 'Out for Delivery', class: 'status-delivery' },
        delivered: { text: 'Delivered', class: 'status-delivered' },
        cancelled: { text: 'Cancelled', class: 'status-cancelled' }
    };
    return statusMap[status] || statusMap['pending'];
}

// ===== Verify session with server =====
async function verifySession() {
    if (!isLoggedIn()) return;

    const result = await apiCall('auth.php?action=check_login');
    if (result.success && result.logged_in) {
        // Session is valid -- update username if needed
        if (result.username) {
            localStorage.setItem('username', result.username);
        }
    } else {
        // Server session expired but localStorage still says logged in
        // Re-login silently is not possible, so clear local state
        console.log('Session expired, clearing local login state');
        localStorage.removeItem('user_id');
        localStorage.removeItem('username');
        localStorage.removeItem('email');
        updateNavigation();
        // Only redirect to login if on a protected page
        const protectedPages = ['cart.html', 'orders.html', 'booking.html', 'profile.html', 'group-order.html'];
        const currentPage = window.location.pathname.split('/').pop();
        if (protectedPages.includes(currentPage)) {
            showToast('Session expired. Please login again.', 'error');
            setTimeout(() => { window.location.href = getLoginUrl(); }, 1500);
        }
    }
}

// ===== Initialize on DOM Load =====
document.addEventListener('DOMContentLoaded', () => {
    updateNavigation();
    updateCartBadge();
    verifySession();

    // Mobile nav toggle
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('.nav-menu');
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('nav-open');
        });
    }
});
