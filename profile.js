// ============================================
// PROFILE PAGE FUNCTIONALITY
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    initializeProfilePage();
});

async function initializeProfilePage() {
    // Check login status
    const loginResult = await checkLogin();
    if (!loginResult.logged_in) {
        window.location.href = 'login.html';
        return;
    }

    // Load user profile
    await loadUserProfile();

    // Update cart count
    await updateCartCount();
}

async function loadUserProfile() {
    const result = await getUser();

    if (result.success) {
        const user = result.data;
        document.getElementById('fullName').value = user.full_name;
        document.getElementById('email').value = user.email;
        document.getElementById('phone').value = user.phone;
        document.getElementById('address').value = user.address || '';
        document.getElementById('language').value = user.preferred_language || 'en';
        document.getElementById('memberSince').textContent = formatDate(user.created_at);

        // Load order count
        const ordersResult = await getOrderHistory();
        if (ordersResult.success) {
            document.getElementById('totalOrders').textContent = ordersResult.data.length;
        }
    } else {
        displayError('Failed to load profile');
    }
}

async function updateProfile(event) {
    event.preventDefault();

    const fullName = document.getElementById('fullName').value;
    const phone = document.getElementById('phone').value;
    const address = document.getElementById('address').value;
    const language = document.getElementById('language').value;

    const result = await updateProfile(fullName, phone, address, language);

    if (result.success) {
        displaySuccess('Profile updated successfully!');
    } else {
        displayError(result.message || 'Failed to update profile');
    }
}

async function logoutUserConfirm() {
    if (confirm('Are you sure you want to logout?')) {
        await logoutUser();
    }
}

async function logoutUser() {
    const result = await logout();
    if (result.success) {
        displaySuccess('Logged out successfully');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }
}

function navigateTo(path) {
    window.location.href = path;
}
