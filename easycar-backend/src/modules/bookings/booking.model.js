/**
 * Booking Model — Expanded for dual-role platform
 * Links customers to workshops with full booking lifecycle
 */
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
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
      index: true,
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    serviceType: {
      type: String,
      required: [true, 'Service type is required'],
      trim: true,
    },
    serviceId: {
      type: String,
      default: '',
    },
    // Keep legacy fields for backward compat
    centerId: {
      type: String,
      default: '',
    },
    centerName: {
      type: String,
      default: '',
    },
    centerLocation: {
      type: String,
      default: '',
    },
    // Scheduling
    scheduledDate: {
      type: Date,
      required: [true, 'Scheduled date is required'],
    },
    scheduledSlot: {
      type: String,
      default: '',
    },
    timeSlot: {
      type: String,
      default: '',
    },
    date: {
      type: String,
      default: () => new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
    },
    notes: {
      type: String,
      default: '',
    },
    workshopNotes: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'completed', 'cancelled', 'confirmed', 'in-progress', 'upcoming'],
      default: 'pending',
    },
    cost: {
      type: Number,
      default: 0,
    },
    price: {
      type: Number,
      default: 0,
    },
    icon: {
      type: String,
      default: 'build',
    },
    desc: {
      type: String,
      default: '',
    },
    // Customer rating after completion
    customerRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    customerReview: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { transform: (doc, ret) => { delete ret.__v; return ret; } },
  }
);

// Compound indexes for efficient queries
bookingSchema.index({ workshopId: 1, status: 1 });
bookingSchema.index({ workshopId: 1, scheduledDate: 1 });
bookingSchema.index({ userId: 1, createdAt: -1 });

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;
