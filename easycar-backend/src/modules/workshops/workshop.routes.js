/**
 * Workshop Routes — Public + Workshop Owner protected routes
 */
const express = require('express');
const router = express.Router();
const {
  getWorkshops, getWorkshopById, setupWorkshop, getMyWorkshop, updateMyWorkshop,
  addService, updateService, deleteService,
  updateSchedule, getAvailableSlots,
  uploadImages, uploadLogo,
  getWorkshopBookings, updateBookingStatus,
  getWorkshopAnalytics,
  deleteWorkshop,
} = require('./workshop.controller');
const { protect, authorizeRoles } = require('../../middleware/auth');
const { upload } = require('../../middleware/upload');

// All routes require authentication
router.use(protect);

// ── Public routes (any authenticated user) ──
router.get('/', getWorkshops);
router.get('/slots/:id', getAvailableSlots); // must be before /:id
router.get('/:id', getWorkshopById);

// ── Workshop Owner routes ──
router.post('/setup', authorizeRoles('workshop', 'admin'), setupWorkshop);
router.get('/my/profile', authorizeRoles('workshop', 'admin'), getMyWorkshop);
router.put('/my/profile', authorizeRoles('workshop', 'admin'), updateMyWorkshop);

// Services
router.post('/my/services', authorizeRoles('workshop', 'admin'), addService);
router.put('/my/services/:serviceId', authorizeRoles('workshop', 'admin'), updateService);
router.delete('/my/services/:serviceId', authorizeRoles('workshop', 'admin'), deleteService);

// Schedule
router.put('/my/schedule', authorizeRoles('workshop', 'admin'), updateSchedule);

// Images
router.post('/my/images', authorizeRoles('workshop', 'admin'), upload.array('images', 6), uploadImages);
router.post('/my/logo', authorizeRoles('workshop', 'admin'), upload.single('logo'), uploadLogo);

// Bookings
router.get('/my/bookings', authorizeRoles('workshop', 'admin'), getWorkshopBookings);
router.patch('/my/bookings/:id/status', authorizeRoles('workshop', 'admin'), updateBookingStatus);

// Analytics
router.get('/my/analytics', authorizeRoles('workshop', 'admin'), getWorkshopAnalytics);

// Admin
router.delete('/:id', authorizeRoles('admin'), deleteWorkshop);

module.exports = router;
