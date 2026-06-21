const Favorite = require('./favorite.model');
const Booking = require('../bookings/booking.model');
const Workshop = require('../workshops/workshop.model');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');

/**
 * GET /api/favorites
 * Fetch all favorites for the logged-in user, sorted by most booked and most recent.
 */
const getFavorites = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const favorites = await Favorite.find({ userId })
    .populate('workshopId', 'name address city logo rating isVerified')
    .sort({ bookingCount: -1, lastBookingDate: -1 })
    .lean();

  // Optionally generate some dynamic AI insight string for the user based on their top favorite
  let personalizedInsight = null;
  if (favorites.length > 0) {
    const topFav = favorites[0];
    const monthsSinceLast = (Date.now() - new Date(topFav.lastBookingDate).getTime()) / (1000 * 60 * 60 * 24 * 30);
    
    // Quick heuristic logic for insight
    if (topFav.serviceId.toLowerCase().includes('oil') && monthsSinceLast >= 3) {
      personalizedInsight = `You frequently book ${topFav.serviceId} every few months. Your next service may be due soon!`;
    } else if (monthsSinceLast >= 6) {
      personalizedInsight = `It's been a while since your last ${topFav.serviceId} at ${topFav.workshopId.name}. Time for a checkup?`;
    } else {
      personalizedInsight = `You usually visit ${topFav.workshopId.name} on ${topFav.preferredDay}s for ${topFav.serviceId}.`;
    }
  }

  sendSuccess(res, {
    favorites,
    insight: personalizedInsight,
  });
});

/**
 * POST /api/favorites/quick-rebook
 * Instantly rebook a favorite service if the preferred slot is available.
 * Body: { favoriteId }
 */
const quickRebook = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { favoriteId } = req.body;

  if (!favoriteId) {
    return sendError(res, 'favoriteId is required', 400);
  }

  const favorite = await Favorite.findOne({ _id: favoriteId, userId }).populate('workshopId');
  if (!favorite) {
    return sendError(res, 'Favorite not found', 404);
  }

  // Determine the next upcoming "preferredDay"
  // For simplicity, we will look for the next instance of that day in the upcoming week
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const targetDayIdx = days.indexOf(favorite.preferredDay) !== -1 ? days.indexOf(favorite.preferredDay) : new Date().getDay();
  
  let targetDate = new Date();
  targetDate.setHours(0, 0, 0, 0); // Start of today
  const currentDayIdx = targetDate.getDay();
  
  let daysToAdd = targetDayIdx - currentDayIdx;
  if (daysToAdd <= 0) {
    daysToAdd += 7; // Next week's instance
  }
  targetDate.setDate(targetDate.getDate() + daysToAdd);

  // Check slot availability (Simplified check, assumes workshop handles concurrency or we check existing pending/accepted)
  const existingBookings = await Booking.countDocuments({
    workshopId: favorite.workshopId._id,
    scheduledDate: { 
      $gte: new Date(targetDate.setHours(0,0,0)), 
      $lte: new Date(targetDate.setHours(23,59,59)) 
    },
    scheduledSlot: favorite.preferredSlot,
    status: { $in: ['pending', 'accepted'] }
  });

  // Workshop max daily capacity (using 20 as default if not defined)
  const maxBookings = favorite.workshopId.schedule?.maxDailyBookings || 20;

  if (existingBookings >= maxBookings) {
    return sendError(res, `Your preferred slot (${favorite.preferredDay} at ${favorite.preferredSlot}) is currently unavailable. Please select an alternative time.`, 400);
  }

  // Create booking
  const newBooking = await Booking.create({
    userId,
    workshopId: favorite.workshopId._id,
    serviceType: favorite.serviceId,
    status: 'pending',
    scheduledDate: targetDate,
    scheduledSlot: favorite.preferredSlot,
    customerNotes: 'Auto-rebooked from Smart Favorites.',
    cost: 0, // In a real app we might fetch the latest price
  });

  // Trigger notification for Workshop
  const notificationService = require('../notifications/notification.service');
  await notificationService.notifyNewBooking(
    favorite.workshopId.ownerId,
    req.user.name || 'Customer',
    favorite.serviceId,
    newBooking._id
  );

  sendSuccess(res, { booking: newBooking }, 'Quick rebook successful! Your slot is reserved.');
});

module.exports = {
  getFavorites,
  quickRebook,
};
