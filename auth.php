<?php
// ============================================
// AUTH API - Login, Register, Logout, User Info
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../utils/AuthHelper.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'register':   handleRegister(); break;
    case 'login':      handleLogin(); break;
    case 'logout':     handleLogout(); break;
    case 'user_info':  handleGetUserInfo(); break;
    case 'update_profile': handleUpdateProfile(); break;
    case 'check_login': handleCheckLogin(); break;
    default: echo apiResponse(false, 'Invalid action');
}

function handleRegister() {
    global $auth;
    if (!isRequestMethod('POST')) { echo apiResponse(false, 'POST method required'); return; }
    $data = getJsonInput();
    $result = $auth->register(
        $data['username'] ?? '', $data['email'] ?? '',
        $data['password'] ?? '', $data['phone'] ?? '', $data['full_name'] ?? ''
    );
    echo json_encode($result);
}

function handleLogin() {
    global $auth;
    if (!isRequestMethod('POST')) { echo apiResponse(false, 'POST method required'); return; }
    $data = getJsonInput();
    $result = $auth->login($data['email'] ?? '', $data['password'] ?? '');
    echo json_encode($result);
}

function handleLogout() {
    destroyUserSession();
    echo apiResponse(true, 'Logged out successfully');
}

function handleGetUserInfo() {
    global $auth;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }
    $user = $auth->getUserInfo($user_id);
    echo $user ? apiResponse(true, 'User info', $user) : apiResponse(false, 'User not found');
}

function handleUpdateProfile() {
    global $auth;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }
    $data = getJsonInput();
    $result = $auth->updateUserInfo($user_id, $data['full_name'] ?? '', $data['phone'] ?? '', $data['address'] ?? '', $data['preferred_language'] ?? 'en');
    echo json_encode($result);
}

function handleCheckLogin() {
    if (isLoggedIn()) {
        echo json_encode(['success' => true, 'logged_in' => true, 'user_id' => $_SESSION['user_id'], 'username' => $_SESSION['username']]);
    } else {
        echo json_encode(['success' => true, 'logged_in' => false]);
    }
}
?>
