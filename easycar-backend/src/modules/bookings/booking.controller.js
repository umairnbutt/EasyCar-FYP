/**
 * Booking Controller — Dual-role: customers create, workshop owners manage
 */
const Booking = require('./booking.model');
const Workshop = require('../workshops/workshop.model');
const User = require('../auth/auth.model');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');
const notificationService = require('../notifications/notification.service');

/**
 * POST /api/bookings — Customer creates a booking
 */
const createBooking = asyncHandler(async (req, res) => {
  const { workshopId, serviceType, serviceId, scheduledDate, scheduledSlot, timeSlot, vehicleId, notes } = req.body;

  if (!workshopId || !serviceType || !scheduledDate) {
    return sendError(res, 'workshopId, serviceType, and scheduledDate are required', 400);
  }

  // Verify workshop exists
  const workshop = await Workshop.findById(workshopId);
  if (!workshop || !workshop.isActive) {
    return sendError(res, 'Workshop not found or inactive', 404);
  }

  // Validate against schedule
  const bookDate = new Date(scheduledDate);
  const dayName = bookDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

  if (!workshop.schedule.workingDays.includes(dayName)) {
    return sendError(res, 'Workshop is closed on this day', 400);
  }

  // Check closed dates
  const isClosed = workshop.schedule.closedDates.some(
    d => new Date(d).toDateString() === bookDate.toDateString()
  );
  if (isClosed) {
    return sendError(res, 'Workshop is closed on this date', 400);
  }

  // Check max daily bookings
  const startOfDay = new Date(bookDate); startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(bookDate); endOfDay.setHours(23, 59, 59, 999);

  const dayBookingCount = await Booking.countDocuments({
    workshopId: workshop._id,
    scheduledDate: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ['pending', 'accepted'] },
  });

  if (dayBookingCount >= (workshop.schedule.maxDailyBookings || 20)) {
    return sendError(res, 'No slots available on this date', 400);
  }

  // Check for double booking on same slot
  const slot = scheduledSlot || timeSlot || '';
  if (slot) {
    const existingSlot = await Booking.findOne({
      workshopId: workshop._id,
      scheduledDate: { $gte: startOfDay, $lte: endOfDay },
      scheduledSlot: slot,
      status: { $in: ['pending', 'accepted'] },
    });
    if (existingSlot) {
      return sendError(res, 'This time slot is already booked', 400);
    }
  }

  // Find service price
  let cost = 0;
  if (serviceId) {
    const svc = workshop.services.find(s => s._id.toString() === serviceId || s.name === serviceType);
    if (svc) cost = svc.price;
  }

  const booking = await Booking.create({
    userId: req.user.id,
    workshopId: workshop._id,
    vehicleId: vehicleId || null,
    serviceType,
    serviceId: serviceId || '',
    centerName: workshop.name,
    centerLocation: `${workshop.address}, ${workshop.city}`,
    scheduledDate: bookDate,
    scheduledSlot: slot,
    timeSlot: slot,
    date: bookDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    notes: notes || '',
    status: 'pending',
    cost,
    price: cost,
    icon: 'build',
    desc: serviceType,
  });

  // Notify workshop owner
  const workshopOwner = await User.findById(workshop.ownerId);
  if (workshopOwner) {
    await notificationService.notifyNewBooking(workshopOwner._id, req.user.name || 'Customer', serviceType, booking._id);
  }

  sendSuccess(res, {
    bookingId: booking._id,
    workshopId: booking.workshopId,
    serviceType: booking.serviceType,
    scheduledDate: booking.scheduledDate,
    scheduledSlot: booking.scheduledSlot,
    status: booking.status,
    cost: booking.cost,
    createdAt: booking.createdAt,
  }, 'Booking submitted — waiting for workshop confirmation', 201);
});

/**
 * GET /api/bookings — Get bookings for current user
 */
const getBookings = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { userId: req.user.id };
  const bookings = await Booking.find(filter)
    .populate('workshopId', 'name address city phone logo')
    .sort({ createdAt: -1 });

  const services = bookings.map((b) => ({
    id: b._id,
    type: b.serviceType,
    icon: b.icon || 'build',
    date: b.date || new Date(b.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    status: b.status,
    location: b.centerName ? `${b.centerName}, ${b.centerLocation}` : '',
    cost: b.cost,
    desc: b.desc || b.serviceType,
    workshopId: b.workshopId,
    scheduledDate: b.scheduledDate,
    scheduledSlot: b.scheduledSlot,
    workshopNotes: b.workshopNotes,
  }));

  sendSuccess(res, { services, message: services.length === 0 ? 'No service history yet. Book your first service!' : undefined });
});

/**
 * GET /api/bookings/:id — Get single booking
 */
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('workshopId', 'name address city phone logo')
    .populate('userId', 'name email phone');
  if (!booking) return sendError(res, 'Booking not found', 404);
  if (req.user.role !== 'admin' && req.user.role !== 'workshop' && booking.userId._id.toString() !== req.user.id) {
    return sendError(res, 'Not authorized', 403);
  }
  sendSuccess(res, { booking });
});

/**
 * PATCH /api/bookings/:id/status — Update booking status (legacy route)
 */
const updateBookingStatusLegacy = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'accepted', 'rejected', 'completed', 'cancelled', 'confirmed', 'in-progress'];
  if (!status || !validStatuses.includes(status)) return sendError(res, `Valid status values: ${validStatuses.join(', ')}`, 400);
  const booking = await Booking.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!booking) return sendError(res, 'Booking not found', 404);

  if (status === 'completed') {
    const favoriteService = require('../favorites/favorite.service');
    favoriteService.analyzeBooking(booking.userId, booking.workshopId, booking.serviceType);
  }

  sendSuccess(res, { booking }, 'Booking status updated');
});

/**
 * DELETE /api/bookings/:id — Cancel booking
 */
const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return sendError(res, 'Booking not found', 404);
  if (req.user.role !== 'admin' && booking.userId.toString() !== req.user.id) return sendError(res, 'Not authorized', 403);

  booking.status = 'cancelled';
  await booking.save();

  // Notify workshop owner about cancellation
  if (booking.workshopId) {
    const workshop = await Workshop.findById(booking.workshopId);
    if (workshop) {
      await notificationService.notifyBookingCancelled(workshop.ownerId, req.user.name || 'Customer', booking._id);
    }
  }

  sendSuccess(res, null, 'Booking cancelled');
});

module.exports = { createBooking, getBookings, getBookingById, updateBookingStatus: updateBookingStatusLegacy, deleteBooking };
