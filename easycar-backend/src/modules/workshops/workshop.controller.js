/**
 * Workshop Controller — Full CRUD + Setup + Services + Schedule + Analytics
 */
const Workshop = require('./workshop.model');
const User = require('../auth/auth.model');
const Booking = require('../bookings/booking.model');
const jwt = require('jsonwebtoken');
const config = require('../../config');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');
const { uploadToCloudinary } = require('../../middleware/upload');

/**
 * Generate new JWT with updated workshopId
 */
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role, workshopId: user.workshopId || null },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
};

// ======================== Public Routes ========================

/**
 * GET /api/workshops — List all active workshops (for customers)
 */
const getWorkshops = asyncHandler(async (req, res) => {
  const { city, service, search } = req.query;
  const filter = { isActive: true, setupCompleted: true };
  if (city) filter.city = new RegExp(city, 'i');
  if (service) filter['services.category'] = service;
  if (search) filter.name = new RegExp(search, 'i');

  const workshops = await Workshop.find(filter)
    .select('name description address city phone rating totalRatings services schedule logo images location')
    .sort({ rating: -1 })
    .limit(50);

  sendSuccess(res, { workshops, count: workshops.length });
});

/**
 * GET /api/workshops/:id — Get workshop details (for customers)
 */
const getWorkshopById = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findById(req.params.id);
  if (!workshop) return sendError(res, 'Workshop not found', 404);
  sendSuccess(res, { workshop });
});

// ======================== Workshop Owner Routes ========================

/**
 * POST /api/workshops/setup — Complete workshop setup wizard
 */
const setupWorkshop = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Check if already has a workshop
  const existing = await Workshop.findOne({ ownerId: userId });
  if (existing) {
    return sendError(res, 'You already have a workshop registered', 400);
  }

  const { name, description, experience, phone, address, city, latitude, longitude, services, schedule } = req.body;

  if (!name || !phone || !address || !city) {
    return sendError(res, 'Name, phone, address, and city are required', 400);
  }

  // Create workshop
  const workshop = await Workshop.create({
    ownerId: userId,
    name: name.trim(),
    description: description || '',
    experience: experience || '',
    phone: phone.trim(),
    address: address.trim(),
    city: city.trim(),
    location: {
      type: 'Point',
      coordinates: [
        parseFloat(longitude) || 74.3587,
        parseFloat(latitude) || 31.5204,
      ],
    },
    services: services || [],
    schedule: schedule || {},
    setupCompleted: true,
  });

  // Link workshop to user
  await User.findByIdAndUpdate(userId, { workshopId: workshop._id });

  // Refresh user for new token
  const user = await User.findById(userId);
  const token = generateToken(user);

  sendSuccess(res, { workshop, token, user: user.toJSON() }, 'Workshop created successfully', 201);
});

/**
 * GET /api/workshops/my — Get own workshop
 */
const getMyWorkshop = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) {
    return sendError(res, 'No workshop found. Please complete setup.', 404);
  }
  sendSuccess(res, { workshop });
});

/**
 * PUT /api/workshops/my — Update own workshop profile
 */
const updateMyWorkshop = asyncHandler(async (req, res) => {
  const { name, description, experience, phone, address, city, latitude, longitude, email } = req.body;
  const updates = {};
  if (name) updates.name = name.trim();
  if (description !== undefined) updates.description = description;
  if (experience !== undefined) updates.experience = experience;
  if (phone) updates.phone = phone.trim();
  if (address) updates.address = address.trim();
  if (city) updates.city = city.trim();
  if (email !== undefined) updates.email = email;
  if (latitude && longitude) {
    updates.location = { type: 'Point', coordinates: [parseFloat(longitude), parseFloat(latitude)] };
  }

  const workshop = await Workshop.findOneAndUpdate(
    { ownerId: req.user.id },
    updates,
    { new: true, runValidators: true }
  );
  if (!workshop) return sendError(res, 'Workshop not found', 404);
  sendSuccess(res, { workshop }, 'Workshop updated successfully');
});

// ======================== Service Management ========================

/**
 * POST /api/workshops/my/services — Add service
 */
const addService = asyncHandler(async (req, res) => {
  const { name, description, price, estimatedDuration, category, isAvailable } = req.body;
  if (!name || price === undefined) return sendError(res, 'Service name and price are required', 400);

  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  workshop.services.push({
    name: name.trim(),
    description: description || '',
    price: parseFloat(price),
    estimatedDuration: parseInt(estimatedDuration) || 30,
    category: category || 'custom',
    isAvailable: isAvailable !== false,
  });

  await workshop.save();
  sendSuccess(res, { services: workshop.services }, 'Service added successfully', 201);
});

/**
 * PUT /api/workshops/my/services/:serviceId — Update service
 */
const updateService = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  const service = workshop.services.id(req.params.serviceId);
  if (!service) return sendError(res, 'Service not found', 404);

  const { name, description, price, estimatedDuration, category, isAvailable } = req.body;
  if (name) service.name = name.trim();
  if (description !== undefined) service.description = description;
  if (price !== undefined) service.price = parseFloat(price);
  if (estimatedDuration) service.estimatedDuration = parseInt(estimatedDuration);
  if (category) service.category = category;
  if (isAvailable !== undefined) service.isAvailable = isAvailable;

  await workshop.save();
  sendSuccess(res, { services: workshop.services }, 'Service updated successfully');
});

/**
 * DELETE /api/workshops/my/services/:serviceId — Delete service
 */
const deleteService = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  const service = workshop.services.id(req.params.serviceId);
  if (!service) return sendError(res, 'Service not found', 404);

  service.deleteOne();
  await workshop.save();
  sendSuccess(res, { services: workshop.services }, 'Service deleted successfully');
});

// ======================== Schedule Management ========================

/**
 * PUT /api/workshops/my/schedule — Update schedule
 */
const updateSchedule = asyncHandler(async (req, res) => {
  const { workingDays, openTime, closeTime, breakStart, breakEnd, slotDuration, maxDailyBookings, closedDates } = req.body;

  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  if (workingDays) workshop.schedule.workingDays = workingDays;
  if (openTime) workshop.schedule.openTime = openTime;
  if (closeTime) workshop.schedule.closeTime = closeTime;
  if (breakStart !== undefined) workshop.schedule.breakStart = breakStart;
  if (breakEnd !== undefined) workshop.schedule.breakEnd = breakEnd;
  if (slotDuration) workshop.schedule.slotDuration = parseInt(slotDuration);
  if (maxDailyBookings) workshop.schedule.maxDailyBookings = parseInt(maxDailyBookings);
  if (closedDates) workshop.schedule.closedDates = closedDates.map(d => new Date(d));

  await workshop.save();
  sendSuccess(res, { schedule: workshop.schedule }, 'Schedule updated successfully');
});

/**
 * GET /api/workshops/:id/slots — Get available slots for a date
 */
const getAvailableSlots = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findById(req.params.id);
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  const { date } = req.query;
  if (!date) return sendError(res, 'Date is required (YYYY-MM-DD)', 400);

  const requestedDate = new Date(date);
  const dayName = requestedDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

  // Check if workshop works on this day
  if (!workshop.schedule.workingDays.includes(dayName)) {
    return sendSuccess(res, { slots: [], message: 'Workshop is closed on this day' });
  }

  // Check if date is in closed dates
  const isClosed = workshop.schedule.closedDates.some(
    d => d.toDateString() === requestedDate.toDateString()
  );
  if (isClosed) {
    return sendSuccess(res, { slots: [], message: 'Workshop is closed on this date' });
  }

  // Generate time slots
  const slots = [];
  const [openH, openM] = workshop.schedule.openTime.split(':').map(Number);
  const [closeH, closeM] = workshop.schedule.closeTime.split(':').map(Number);
  const [breakStartH, breakStartM] = (workshop.schedule.breakStart || '13:00').split(':').map(Number);
  const [breakEndH, breakEndM] = (workshop.schedule.breakEnd || '14:00').split(':').map(Number);
  const duration = workshop.schedule.slotDuration || 30;

  let currentMinutes = openH * 60 + openM;
  const closeMinutes = closeH * 60 + closeM;
  const breakStartMinutes = breakStartH * 60 + breakStartM;
  const breakEndMinutes = breakEndH * 60 + breakEndM;

  while (currentMinutes + duration <= closeMinutes) {
    // Skip break time
    if (currentMinutes >= breakStartMinutes && currentMinutes < breakEndMinutes) {
      currentMinutes = breakEndMinutes;
      continue;
    }

    const h = Math.floor(currentMinutes / 60);
    const m = currentMinutes % 60;
    const timeStr = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    slots.push(timeStr);
    currentMinutes += duration;
  }

  // Check existing bookings for this date to mark booked slots
  const startOfDay = new Date(requestedDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(requestedDate);
  endOfDay.setHours(23, 59, 59, 999);

  const existingBookings = await Booking.find({
    workshopId: workshop._id,
    scheduledDate: { $gte: startOfDay, $lte: endOfDay },
    status: { $in: ['pending', 'accepted'] },
  }).select('scheduledSlot');

  const bookedSlots = existingBookings.map(b => b.scheduledSlot);
  const maxBookings = workshop.schedule.maxDailyBookings || 20;
  const totalBooked = existingBookings.length;

  const availableSlots = slots.map(slot => ({
    time: slot,
    available: !bookedSlots.includes(slot) && totalBooked < maxBookings,
  }));

  sendSuccess(res, { slots: availableSlots, date, maxBookings, totalBooked });
});

// ======================== Image Upload ========================

/**
 * POST /api/workshops/my/images — Upload workshop images
 */
const uploadImages = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  if (!req.files || req.files.length === 0) {
    return sendError(res, 'No images provided', 400);
  }

  const uploadedUrls = [];
  for (const file of req.files) {
    try {
      const result = await uploadToCloudinary(file.buffer, `easycar/workshops/${workshop._id}`);
      uploadedUrls.push(result.url);
    } catch (err) {
      console.error('[Workshop] Image upload failed:', err.message);
    }
  }

  workshop.images = [...workshop.images, ...uploadedUrls];
  await workshop.save();

  sendSuccess(res, { images: workshop.images }, `${uploadedUrls.length} image(s) uploaded`);
});

/**
 * POST /api/workshops/my/logo — Upload workshop logo
 */
const uploadLogo = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  if (!req.file) return sendError(res, 'No logo image provided', 400);

  const result = await uploadToCloudinary(req.file.buffer, `easycar/workshops/${workshop._id}/logo`);
  workshop.logo = result.url;
  await workshop.save();

  sendSuccess(res, { logo: workshop.logo }, 'Logo uploaded successfully');
});

// ======================== Workshop Bookings ========================

/**
 * GET /api/workshops/my/bookings — Get all bookings for workshop
 */
const getWorkshopBookings = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  const { status, page = 1, limit = 20 } = req.query;
  const filter = { workshopId: workshop._id };
  if (status) filter.status = status;

  const bookings = await Booking.find(filter)
    .populate('userId', 'name email phone')
    .populate('vehicleId', 'make model year')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .lean();

  const total = await Booking.countDocuments(filter);

  // Check for repeat customers using Favorites
  const Favorite = require('../favorites/favorite.model');
  const userIds = [...new Set(bookings.map(b => b.userId?._id?.toString()).filter(Boolean))];
  const favoriteDocs = await Favorite.find({ workshopId: workshop._id, userId: { $in: userIds } }).select('userId').lean();
  const repeatCustomerIds = new Set(favoriteDocs.map(f => f.userId.toString()));

  const enrichedBookings = bookings.map(b => ({
    ...b,
    isRepeatCustomer: b.userId && repeatCustomerIds.has(b.userId._id.toString())
  }));

  sendSuccess(res, { bookings: enrichedBookings, total, page: parseInt(page), pages: Math.ceil(total / limit) });
});

/**
 * PATCH /api/workshops/my/bookings/:id/status — Update booking status
 */
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, workshopNotes } = req.body;
  const validStatuses = ['accepted', 'rejected', 'completed'];
  if (!status || !validStatuses.includes(status)) {
    return sendError(res, `Valid status values: ${validStatuses.join(', ')}`, 400);
  }

  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  const booking = await Booking.findOne({ _id: req.params.id, workshopId: workshop._id });
  if (!booking) return sendError(res, 'Booking not found', 404);

  // Validate status transitions
  if (status === 'accepted' && booking.status !== 'pending') {
    return sendError(res, 'Can only accept pending bookings', 400);
  }
  if (status === 'rejected' && booking.status !== 'pending') {
    return sendError(res, 'Can only reject pending bookings', 400);
  }
  if (status === 'completed' && booking.status !== 'accepted') {
    return sendError(res, 'Can only complete accepted bookings', 400);
  }

  booking.status = status;
  if (workshopNotes) booking.workshopNotes = workshopNotes;
  await booking.save();

  // Send notification to customer
  const notificationService = require('../notifications/notification.service');
  const customer = await User.findById(booking.userId);

  if (status === 'accepted') {
    await notificationService.notifyBookingAccepted(booking.userId, workshop.name, booking._id);
  } else if (status === 'rejected') {
    await notificationService.notifyBookingRejected(booking.userId, workshop.name, booking._id);
  } else if (status === 'completed') {
    await notificationService.notifyBookingCompleted(booking.userId, workshop.name, booking.serviceType, booking._id);
    
    // Trigger Smart Favorite Booking Analysis Engine
    const favoriteService = require('../favorites/favorite.service');
    favoriteService.analyzeBooking(booking.userId, workshop._id, booking.serviceType);
  }

  sendSuccess(res, { booking }, `Booking ${status} successfully`);
});

// ======================== Analytics ========================

/**
 * GET /api/workshops/my/analytics — Workshop analytics dashboard
 */
const getWorkshopAnalytics = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findOne({ ownerId: req.user.id });
  if (!workshop) return sendError(res, 'Workshop not found', 404);

  const workshopId = workshop._id;

  // Total bookings by status
  const bookingsByStatus = await Booking.aggregate([
    { $match: { workshopId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  // Total revenue (from completed bookings)
  const revenueResult = await Booking.aggregate([
    { $match: { workshopId, status: 'completed' } },
    { $group: { _id: null, total: { $sum: '$cost' }, count: { $sum: 1 } } },
  ]);

  // Popular services
  const popularServices = await Booking.aggregate([
    { $match: { workshopId } },
    { $group: { _id: '$serviceType', count: { $sum: 1 }, revenue: { $sum: '$cost' } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  // Booking trends (last 30 days)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const bookingTrends = await Booking.aggregate([
    { $match: { workshopId, createdAt: { $gte: thirtyDaysAgo } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 }, revenue: { $sum: '$cost' } } },
    { $sort: { _id: 1 } },
  ]);

  // Average rating
  const avgRating = workshop.rating;
  const totalRatings = workshop.totalRatings;

  // Completion rate
  const totalBookings = await Booking.countDocuments({ workshopId });
  const completedBookings = await Booking.countDocuments({ workshopId, status: 'completed' });
  const completionRate = totalBookings > 0 ? ((completedBookings / totalBookings) * 100).toFixed(1) : 0;

  // Today's stats
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const todayBookings = await Booking.countDocuments({
    workshopId,
    scheduledDate: { $gte: todayStart, $lte: todayEnd },
    status: { $in: ['pending', 'accepted'] },
  });

  const pendingBookings = await Booking.countDocuments({ workshopId, status: 'pending' });

  sendSuccess(res, {
    totalBookings,
    completedBookings,
    pendingBookings,
    todayBookings,
    completionRate: parseFloat(completionRate),
    revenue: revenueResult[0]?.total || 0,
    revenueBookings: revenueResult[0]?.count || 0,
    avgRating,
    totalRatings,
    bookingsByStatus,
    popularServices,
    bookingTrends,
  });
});

// Legacy delete
const deleteWorkshop = asyncHandler(async (req, res) => {
  const workshop = await Workshop.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
  if (!workshop) return sendError(res, 'Workshop not found', 404);
  sendSuccess(res, null, 'Workshop deactivated');
});

module.exports = {
  getWorkshops, getWorkshopById, setupWorkshop, getMyWorkshop, updateMyWorkshop,
  addService, updateService, deleteService,
  updateSchedule, getAvailableSlots,
  uploadImages, uploadLogo,
  getWorkshopBookings, updateBookingStatus,
  getWorkshopAnalytics,
  deleteWorkshop,
};
