// ============================================
// I18N.JS - Internationalization (English + Tamil)
// ============================================

const translations = {
    en: {
        // Navigation
        'nav.home': 'Home',
        'nav.restaurants': 'Restaurants',
        'nav.menu': 'Menu',
        'nav.cart': 'Cart',
        'nav.orders': 'My Orders',
        'nav.booking': 'Book Table',
        'nav.group': 'Group Order',
        'nav.login': 'Login',
        'nav.register': 'Register',
        'nav.profile': 'Profile',
        'nav.logout': 'Logout',

        // Home Page
        'home.hero.title': 'Smart Food Ordering, Personalized for You',
        'home.hero.subtitle': 'AI-powered recommendations, mood-based suggestions & more',
        'home.search.placeholder': 'Search restaurants, cuisines...',
        'home.featured': 'Featured Restaurants',
        'home.ai.title': 'Smart Suggestions',
        'home.mood.title': 'How are you feeling?',
        'home.budget.title': 'Find meals in your budget',
        'home.budget.placeholder': 'Enter your budget (₹)',
        'home.budget.btn': 'Find Meals',
        'home.weather.title': 'Weather-based picks',
        'home.health.title': 'Health Mode',

        // Moods
        'mood.happy': 'Happy',
        'mood.tired': 'Tired',
        'mood.stressed': 'Stressed',
        'mood.sick': 'Sick',
        'mood.hungry': 'Hungry',

        // Weather
        'weather.hot': 'Hot',
        'weather.cold': 'Cold',
        'weather.rainy': 'Rainy',

        // Health Modes
        'health.weight_loss': 'Weight Loss',
        'health.gym_diet': 'Gym Diet',
        'health.sick_mode': 'Sick Mode',
        'health.diabetic': 'Diabetic Friendly',
        'health.normal': 'Normal',

        // Restaurants
        'restaurants.title': 'Nearby Restaurants',
        'restaurants.search': 'Search restaurants...',
        'restaurants.filter.all': 'All',
        'restaurants.filter.low': 'Budget Friendly',
        'restaurants.filter.average': 'Mid Range',
        'restaurants.filter.high': 'Premium',
        'restaurants.cuisine': 'Cuisine',
        'restaurants.rating': 'Rating',
        'restaurants.wait': 'Wait Time',
        'restaurants.view_menu': 'View Menu',

        // Menu
        'menu.title': 'Menu',
        'menu.add_to_cart': 'Add to Cart',
        'menu.calories': 'calories',
        'menu.veg': 'Vegetarian',
        'menu.nonveg': 'Non-Veg',
        'menu.spicy': 'Spicy',
        'menu.combos': 'Smart Combo Deals',
        'menu.best_time': 'Best Time to Order',

        // Cart
        'cart.title': 'Your Cart',
        'cart.empty': 'Your cart is empty',
        'cart.empty.desc': 'Add some delicious items from our restaurants!',
        'cart.subtotal': 'Subtotal',
        'cart.delivery': 'Delivery Fee',
        'cart.total': 'Total',
        'cart.address': 'Delivery Address',
        'cart.address.placeholder': 'Enter your delivery address',
        'cart.instructions': 'Special Instructions',
        'cart.instructions.placeholder': 'Any special requests...',
        'cart.place_order': 'Place Order',
        'cart.clear': 'Clear Cart',
        'cart.browse': 'Browse Restaurants',

        // Orders
        'orders.title': 'Order History',
        'orders.no_orders': 'No orders yet',
        'orders.track': 'Track Order',
        'orders.reorder': 'Reorder',
        'orders.cancel': 'Cancel Order',
        'orders.details': 'Order Details',
        'orders.habits': 'Your Eating Habits',

        // Status
        'status.pending': 'Pending',
        'status.confirmed': 'Confirmed',
        'status.preparing': 'Preparing',
        'status.out_for_delivery': 'Out for Delivery',
        'status.delivered': 'Delivered',
        'status.cancelled': 'Cancelled',

        // Booking
        'booking.title': 'Book a Table',
        'booking.restaurant': 'Select Restaurant',
        'booking.date': 'Date',
        'booking.time': 'Time',
        'booking.people': 'Number of People',
        'booking.requests': 'Special Requests',
        'booking.submit': 'Book Table',
        'booking.my_bookings': 'My Bookings',
        'booking.cancel': 'Cancel Booking',

        // Group Order
        'group.title': 'Group Order',
        'group.create': 'Create Group Order',
        'group.join': 'Join Group Order',
        'group.name': 'Group Name',
        'group.code': 'Group Code',
        'group.code.placeholder': 'Enter group code',
        'group.members': 'Members',
        'group.split_bill': 'Split Bill',
        'group.finalize': 'Finalize & Place Order',
        'group.share': 'Share this code with friends',

        // Profile
        'profile.title': 'My Profile',
        'profile.health': 'Health Profile',
        'profile.insights': 'AI Insights',
        'profile.notifications': 'Smart Notifications',
        'profile.language': 'Language Preference',
        'profile.save': 'Save Changes',
        'profile.allergies': 'Allergies',
        'profile.dietary': 'Dietary Preferences',

        // Auth
        'auth.login.title': 'Welcome Back',
        'auth.login.subtitle': 'Login to your account',
        'auth.login.email': 'Email Address',
        'auth.login.password': 'Password',
        'auth.login.btn': 'Login',
        'auth.login.no_account': "Don't have an account?",
        'auth.register.title': 'Create Account',
        'auth.register.subtitle': 'Join FoodSmart today',
        'auth.register.fullname': 'Full Name',
        'auth.register.username': 'Username',
        'auth.register.email': 'Email Address',
        'auth.register.phone': 'Phone Number',
        'auth.register.password': 'Password',
        'auth.register.confirm': 'Confirm Password',
        'auth.register.btn': 'Register',
        'auth.register.has_account': 'Already have an account?',

        // Voice
        'voice.title': 'Food Assistant',
        'voice.speak': 'Speak Now',
        'voice.hint': 'Try: "I am tired", "stomach pain", "I am hungry"',

        // General
        'general.loading': 'Loading...',
        'general.no_results': 'No results found',
        'general.error': 'Something went wrong',
        'general.success': 'Success!',
        'general.min': 'min',
        'general.each': 'each'
    },

    ta: {
        // Navigation
        'nav.home': 'முகப்பு',
        'nav.restaurants': 'உணவகங்கள்',
        'nav.menu': 'பட்டியல்',
        'nav.cart': 'வண்டி',
        'nav.orders': 'எனது ஆர்டர்கள்',
        'nav.booking': 'மேசை முன்பதிவு',
        'nav.group': 'குழு ஆர்டர்',
        'nav.login': 'உள்நுழை',
        'nav.register': 'பதிவு',
        'nav.profile': 'சுயவிவரம்',
        'nav.logout': 'வெளியேறு',

        // Home Page
        'home.hero.title': 'உங்களுக்கான ஸ்மார்ட் உணவு ஆர்டர்',
        'home.hero.subtitle': 'AI பரிந்துரைகள், மனநிலை அடிப்படையிலான பரிந்துரைகள் & மேலும்',
        'home.search.placeholder': 'உணவகங்கள், உணவு வகைகள் தேடுங்கள்...',
        'home.featured': 'சிறப்பு உணவகங்கள்',
        'home.ai.title': 'ஸ்மார்ட் பரிந்துரைகள்',
        'home.mood.title': 'நீங்கள் எப்படி உணர்கிறீர்கள்?',
        'home.budget.title': 'உங்கள் பட்ஜெட்டில் உணவு',
        'home.budget.placeholder': 'உங்கள் பட்ஜெட்டை உள்ளிடுக (₹)',
        'home.budget.btn': 'உணவு கண்டுபிடி',
        'home.weather.title': 'வானிலை அடிப்படையிலான தேர்வுகள்',
        'home.health.title': 'ஆரோக்கிய பயன்முறை',

        // Moods
        'mood.happy': 'மகிழ்ச்சி',
        'mood.tired': 'சோர்வு',
        'mood.stressed': 'மன அழுத்தம்',
        'mood.sick': 'உடல்நிலை சரியில்லை',
        'mood.hungry': 'பசி',

        // Weather
        'weather.hot': 'வெப்பம்',
        'weather.cold': 'குளிர்',
        'weather.rainy': 'மழை',

        // Health Modes
        'health.weight_loss': 'எடை இழப்பு',
        'health.gym_diet': 'ஜிம் உணவு',
        'health.sick_mode': 'நோய் பயன்முறை',
        'health.diabetic': 'நீரிழிவு நட்பு',
        'health.normal': 'சாதாரண',

        // Restaurants
        'restaurants.title': 'அருகிலுள்ள உணவகங்கள்',
        'restaurants.search': 'உணவகங்கள் தேடுங்கள்...',
        'restaurants.filter.all': 'அனைத்தும்',
        'restaurants.filter.low': 'குறைந்த விலை',
        'restaurants.filter.average': 'நடுத்தர விலை',
        'restaurants.filter.high': 'பிரீமியம்',
        'restaurants.cuisine': 'உணவு வகை',
        'restaurants.rating': 'மதிப்பீடு',
        'restaurants.wait': 'காத்திருப்பு நேரம்',
        'restaurants.view_menu': 'பட்டியலைக் காண்க',

        // Menu
        'menu.title': 'பட்டியல்',
        'menu.add_to_cart': 'வண்டியில் சேர்',
        'menu.calories': 'கலோரிகள்',
        'menu.veg': 'சைவம்',
        'menu.nonveg': 'அசைவம்',
        'menu.spicy': 'காரம்',
        'menu.combos': 'ஸ்மார்ட் காம்போ',
        'menu.best_time': 'ஆர்டர் செய்ய சிறந்த நேரம்',

        // Cart
        'cart.title': 'உங்கள் வண்டி',
        'cart.empty': 'உங்கள் வண்டி காலியாக உள்ளது',
        'cart.empty.desc': 'உணவகங்களிலிருந்து சுவையான உணவுகளைச் சேர்க்கவும்!',
        'cart.subtotal': 'கூட்டுத்தொகை',
        'cart.delivery': 'டெலிவரி கட்டணம்',
        'cart.total': 'மொத்தம்',
        'cart.address': 'டெலிவரி முகவரி',
        'cart.address.placeholder': 'உங்கள் டெலிவரி முகவரியை உள்ளிடுக',
        'cart.instructions': 'சிறப்பு அறிவுறுத்தல்கள்',
        'cart.instructions.placeholder': 'ஏதேனும் சிறப்பு கோரிக்கைகள்...',
        'cart.place_order': 'ஆர்டர் செய்',
        'cart.clear': 'வண்டியை காலி செய்',
        'cart.browse': 'உணவகங்களை பார்க்க',

        // Orders
        'orders.title': 'ஆர்டர் வரலாறு',
        'orders.no_orders': 'இதுவரை ஆர்டர்கள் இல்லை',
        'orders.track': 'ஆர்டர் கண்காணி',
        'orders.reorder': 'மீண்டும் ஆர்டர்',
        'orders.cancel': 'ஆர்டர் ரத்து',
        'orders.details': 'ஆர்டர் விவரங்கள்',
        'orders.habits': 'உங்கள் உணவுப் பழக்கங்கள்',

        // Status
        'status.pending': 'நிலுவையில்',
        'status.confirmed': 'உறுதிப்படுத்தப்பட்டது',
        'status.preparing': 'தயாரிக்கப்படுகிறது',
        'status.out_for_delivery': 'டெலிவரிக்கு புறப்பட்டது',
        'status.delivered': 'வழங்கப்பட்டது',
        'status.cancelled': 'ரத்து செய்யப்பட்டது',

        // Booking
        'booking.title': 'மேசை முன்பதிவு',
        'booking.restaurant': 'உணவகத்தைத் தேர்ந்தெடுக்கவும்',
        'booking.date': 'தேதி',
        'booking.time': 'நேரம்',
        'booking.people': 'நபர்களின் எண்ணிக்கை',
        'booking.requests': 'சிறப்பு கோரிக்கைகள்',
        'booking.submit': 'மேசை முன்பதிவு செய்',
        'booking.my_bookings': 'எனது முன்பதிவுகள்',
        'booking.cancel': 'முன்பதிவு ரத்து',

        // Group Order
        'group.title': 'குழு ஆர்டர்',
        'group.create': 'குழு ஆர்டர் உருவாக்கு',
        'group.join': 'குழு ஆர்டரில் சேர்',
        'group.name': 'குழு பெயர்',
        'group.code': 'குழு குறியீடு',
        'group.code.placeholder': 'குழு குறியீட்டை உள்ளிடுக',
        'group.members': 'உறுப்பினர்கள்',
        'group.split_bill': 'பில் பிரிப்பு',
        'group.finalize': 'ஆர்டரை முடிவு செய்',
        'group.share': 'இந்த குறியீட்டை நண்பர்களுடன் பகிரவும்',

        // Profile
        'profile.title': 'எனது சுயவிவரம்',
        'profile.health': 'ஆரோக்கிய சுயவிவரம்',
        'profile.insights': 'AI நுண்ணறிவுகள்',
        'profile.notifications': 'ஸ்மார்ட் அறிவிப்புகள்',
        'profile.language': 'மொழி விருப்பம்',
        'profile.save': 'மாற்றங்களைச் சேமி',
        'profile.allergies': 'ஒவ்வாமைகள்',
        'profile.dietary': 'உணவு விருப்பங்கள்',

        // Auth
        'auth.login.title': 'மீண்டும் வருக',
        'auth.login.subtitle': 'உங்கள் கணக்கில் உள்நுழையுங்கள்',
        'auth.login.email': 'மின்னஞ்சல் முகவரி',
        'auth.login.password': 'கடவுச்சொல்',
        'auth.login.btn': 'உள்நுழை',
        'auth.login.no_account': 'கணக்கு இல்லையா?',
        'auth.register.title': 'கணக்கை உருவாக்கு',
        'auth.register.subtitle': 'இன்றே FoodSmart இல் சேரவும்',
        'auth.register.fullname': 'முழு பெயர்',
        'auth.register.username': 'பயனர் பெயர்',
        'auth.register.email': 'மின்னஞ்சல் முகவரி',
        'auth.register.phone': 'தொலைபேசி எண்',
        'auth.register.password': 'கடவுச்சொல்',
        'auth.register.confirm': 'கடவுச்சொல்லை உறுதிப்படுத்து',
        'auth.register.btn': 'பதிவு செய்',
        'auth.register.has_account': 'ஏற்கனவே கணக்கு உள்ளதா?',

        // Voice
        'voice.title': 'உணவு உதவியாளர்',
        'voice.speak': 'இப்போது பேசுங்கள்',
        'voice.hint': 'முயற்சி: "நான் சோர்வாக இருக்கிறேன்", "வயிற்று வலி", "நான் பசியாக இருக்கிறேன்"',

        // General
        'general.loading': 'ஏற்றுகிறது...',
        'general.no_results': 'முடிவுகள் எதுவும் கிடைக்கவில்லை',
        'general.error': 'ஏதோ தவறு நடந்தது',
        'general.success': 'வெற்றி!',
        'general.min': 'நிமிடம்',
        'general.each': 'ஒவ்வொன்றும்'
    }
};

// ===== Get Current Language =====
function getCurrentLanguage() {
    return localStorage.getItem('preferred_language') || 'en';
}

// ===== Translate Function =====
function t(key) {
    const lang = getCurrentLanguage();
    return (translations[lang] && translations[lang][key]) || translations['en'][key] || key;
}

// ===== Set Language =====
function setLanguage(lang) {
    localStorage.setItem('preferred_language', lang);
    applyTranslations();

    // Update language toggle button
    const toggleBtn = document.getElementById('lang-toggle');
    if (toggleBtn) {
        toggleBtn.textContent = lang === 'en' ? 'EN' : 'தமிழ்';
    }
}

// ===== Toggle Language =====
function toggleLanguage() {
    const current = getCurrentLanguage();
    setLanguage(current === 'en' ? 'ta' : 'en');
}

// ===== Apply Translations to All Elements =====
function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        const translated = t(key);
        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
            el.placeholder = translated;
        } else {
            el.textContent = translated;
        }
    });
}

// ===== Initialize on Load =====
document.addEventListener('DOMContentLoaded', () => {
    applyTranslations();

    const toggleBtn = document.getElementById('lang-toggle');
    if (toggleBtn) {
        toggleBtn.textContent = getCurrentLanguage() === 'en' ? 'EN' : 'தமிழ்';
        toggleBtn.addEventListener('click', toggleLanguage);
    }
});
