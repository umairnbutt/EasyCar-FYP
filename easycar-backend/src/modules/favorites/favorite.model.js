const mongoose = require('mongoose');

const favoriteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workshopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workshop',
      required: true,
    },
    serviceId: {
      type: String, // Keeping as string to represent the service type/name since services are usually strings in this system (e.g., 'Oil Change')
      required: true,
    },
    bookingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastBookingDate: {
      type: Date,
      default: null,
    },
    preferredSlot: {
      type: String,
      default: '',
    },
    preferredDay: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Ensure no duplicates for user + workshop + service combination
favoriteSchema.index({ userId: 1, workshopId: 1, serviceId: 1 }, { unique: true });

// Optimize query for fetching a user's favorites sorted by booking frequency
favoriteSchema.index({ userId: 1, bookingCount: -1 });

const Favorite = mongoose.model('Favorite', favoriteSchema);

module.exports = Favorite;
