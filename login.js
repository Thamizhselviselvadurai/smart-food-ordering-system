// ============================================
// LOGIN & REGISTRATION PAGE FUNCTIONALITY
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    // Check if already logged in
    checkLogin().then(result => {
        if (result.logged_in) {
            window.location.href = 'index.html';
        }
    });

    // Show register form by default
    showRegisterForm();
});

function showLoginForm() {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('registerForm').style.display = 'none';
}

function showRegisterForm() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
}

async function submitLogin(event) {
    event.preventDefault();

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    const result = await login(email, password);

    if (result.success) {
        displaySuccess('Login successful! Redirecting...');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    } else {
        displayError(result.message || 'Login failed. Please try again.');
    }
}

async function submitRegister(event) {
    event.preventDefault();

    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const phone = document.getElementById('registerPhone').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;

    // Validate passwords match
    if (password !== confirmPassword) {
        displayError('Passwords do not match!');
        return;
    }

    if (password.length < 6) {
        displayError('Password must be at least 6 characters long!');
        return;
    }

    const result = await register(name, email, password, phone, name);

    if (result.success) {
        displaySuccess('Registration successful! Now logging you in...');
        
        // Auto-login after registration
        setTimeout(async () => {
            const loginResult = await login(email, password);
            if (loginResult.success) {
                window.location.href = 'index.html';
            }
        }, 1000);
    } else {
        displayError(result.message || 'Registration failed. Please try again.');
    }
}
