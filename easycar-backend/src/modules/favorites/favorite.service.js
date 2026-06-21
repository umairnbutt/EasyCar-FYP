const Favorite = require('./favorite.model');
const Booking = require('../bookings/booking.model');

/**
 * AI Booking Analysis Engine
 * Analyzes a user's booking history after a service is completed to detect and update
 * "Smart Favorites" automatically.
 *
 * @param {string} userId
 * @param {string} workshopId
 * @param {string} serviceId (e.g. 'Oil Change')
 */
const analyzeBooking = async (userId, workshopId, serviceId) => {
  try {
    // 1. Fetch all completed bookings for this specific combination
    const bookings = await Booking.find({
      userId,
      workshopId,
      serviceType: serviceId,
      status: 'completed',
    }).lean();

    const bookingCount = bookings.length;

    // 2. A favorite is only created if booked 2 or more times
    if (bookingCount >= 2) {
      // 3. Calculate preferred day and slot
      const dayFrequency = {};
      const slotFrequency = {};
      let lastBookingDate = null;

      bookings.forEach((booking) => {
        // Track last booking date
        const bookingDate = new Date(booking.scheduledDate || booking.createdAt);
        if (!lastBookingDate || bookingDate > lastBookingDate) {
          lastBookingDate = bookingDate;
        }

        // Calculate Day frequency
        const dayOfWeek = bookingDate.toLocaleDateString('en-US', { weekday: 'long' });
        if (dayOfWeek !== 'Invalid Date') {
          dayFrequency[dayOfWeek] = (dayFrequency[dayOfWeek] || 0) + 1;
        }

        // Calculate Slot frequency
        const slot = booking.scheduledSlot;
        if (slot) {
          slotFrequency[slot] = (slotFrequency[slot] || 0) + 1;
        }
      });

      // Find most frequent day
      let preferredDay = '';
      let maxDayCount = 0;
      for (const [day, count] of Object.entries(dayFrequency)) {
        if (count > maxDayCount) {
          maxDayCount = count;
          preferredDay = day;
        }
      }

      // Find most frequent slot
      let preferredSlot = '';
      let maxSlotCount = 0;
      for (const [slot, count] of Object.entries(slotFrequency)) {
        if (count > maxSlotCount) {
          maxSlotCount = count;
          preferredSlot = slot;
        }
      }

      // 4. Upsert the Favorite document
      await Favorite.findOneAndUpdate(
        { userId, workshopId, serviceId },
        {
          $set: {
            bookingCount,
            lastBookingDate,
            preferredDay,
            preferredSlot,
          },
        },
        { upsert: true, new: true }
      );

      console.log(`[Favorites] Smart Favorite updated for User ${userId}: ${serviceId} at Workshop ${workshopId}`);
    }
  } catch (error) {
    console.error(`[Favorites] Error analyzing booking for favorites:`, error);
  }
};

module.exports = {
  analyzeBooking,
};
