<?php
// ============================================
// TABLE BOOKINGS API
// ============================================

require_once __DIR__ . '/../config/session.php';
require_once __DIR__ . '/../config/db.php';

setCorsHeaders();
if (isRequestMethod('OPTIONS')) { http_response_code(200); exit; }

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'create':  handleCreateBooking(); break;
    case 'list':    handleListBookings(); break;
    case 'cancel':  handleCancelBooking(); break;
    default: echo apiResponse(false, 'Invalid action');
}

function handleCreateBooking() {
    global $conn;
    if (!isRequestMethod('POST')) { echo apiResponse(false, 'POST required'); return; }
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $data = getJsonInput();
    $restaurant_id = intval($data['restaurant_id'] ?? 0);
    $booking_date = $data['booking_date'] ?? '';
    $booking_time = $data['booking_time'] ?? '';
    $num_people = intval($data['number_of_people'] ?? 1);
    $requests = $data['special_requests'] ?? '';

    if (!$restaurant_id || !$booking_date || !$booking_time) {
        echo apiResponse(false, 'Restaurant, date and time are required');
        return;
    }

    $table_name = 'Table ' . rand(1, 20);
    $stmt = $conn->prepare("INSERT INTO table_bookings (user_id, restaurant_id, booking_date, booking_time, number_of_people, table_name, special_requests) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("iississ", $user_id, $restaurant_id, $booking_date, $booking_time, $num_people, $table_name, $requests);

    if ($stmt->execute()) {
        echo apiResponse(true, 'Table booked successfully', [
            'booking_id' => $conn->insert_id,
            'table_name' => $table_name
        ]);
    } else {
        echo apiResponse(false, 'Booking failed');
    }
}

function handleListBookings() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $stmt = $conn->prepare("SELECT b.*, r.name as restaurant_name, r.location
        FROM table_bookings b JOIN restaurants r ON b.restaurant_id = r.restaurant_id
        WHERE b.user_id = ? ORDER BY b.booking_date DESC, b.booking_time DESC");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $bookings = [];
    while ($row = $result->fetch_assoc()) { $bookings[] = $row; }
    echo apiResponse(true, 'Bookings list', $bookings);
}

function handleCancelBooking() {
    global $conn;
    $user_id = getCurrentUserId();
    if (!$user_id) { echo apiResponse(false, 'Not logged in'); return; }

    $data = getJsonInput();
    $booking_id = intval($data['booking_id'] ?? $_GET['booking_id'] ?? 0);

    $stmt = $conn->prepare("UPDATE table_bookings SET booking_status = 'cancelled' WHERE booking_id = ? AND user_id = ? AND booking_status = 'pending'");
    $stmt->bind_param("ii", $booking_id, $user_id);
    $stmt->execute();
    echo $stmt->affected_rows > 0 ? apiResponse(true, 'Booking cancelled') : apiResponse(false, 'Cannot cancel this booking');
}
?>
