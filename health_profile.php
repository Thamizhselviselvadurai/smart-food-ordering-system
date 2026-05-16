<?php
// ============================================
// HEALTH PROFILE API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/db.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'get':
        $user_id = getCurrentUserId();
        if (!$user_id) { echo apiResponse(false, 'Not logged in'); break; }
        $stmt = $conn->prepare("SELECT * FROM health_profiles WHERE user_id = ?");
        $stmt->bind_param("i", $user_id);
        $stmt->execute();
        $profile = $stmt->get_result()->fetch_assoc();
        echo apiResponse(true, 'Health profile', $profile);
        break;

    case 'update':
        $user_id = getCurrentUserId();
        if (!$user_id) { echo apiResponse(false, 'Not logged in'); break; }
        $data = getJsonInput();

        $stmt = $conn->prepare("INSERT INTO health_profiles (user_id, health_mode, allergies, dietary_preferences, medical_conditions)
            VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE health_mode = VALUES(health_mode), allergies = VALUES(allergies),
            dietary_preferences = VALUES(dietary_preferences), medical_conditions = VALUES(medical_conditions)");
        $health_mode = $data['health_mode'] ?? 'normal';
        $allergies = $data['allergies'] ?? '';
        $dietary = $data['dietary_preferences'] ?? '';
        $medical = $data['medical_conditions'] ?? '';
        $stmt->bind_param("issss", $user_id, $health_mode, $allergies, $dietary, $medical);
        $stmt->execute();
        echo apiResponse(true, 'Health profile updated');
        break;

    default:
        echo apiResponse(false, 'Invalid action');
}
?>
