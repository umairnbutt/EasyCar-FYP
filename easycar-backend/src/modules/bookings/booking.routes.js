/**
 * Booking Routes
 */
const express = require('express');
const router = express.Router();
const { createBooking, getBookings, getBookingById, updateBookingStatus, deleteBooking } = require('./booking.controller');
const { protect, authorizeRoles } = require('../../middleware/auth');

router.use(protect);

router.post('/', createBooking);
router.get('/', getBookings);
router.get('/:id', getBookingById);
router.patch('/:id/status', authorizeRoles('workshop', 'admin'), updateBookingStatus);
router.delete('/:id', deleteBooking);

module.exports = router;
