/**
 * Workshop Model — Full production-grade schema
 * Supports: services, schedule, ratings, images, location
 */
const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  estimatedDuration: { type: Number, default: 30 }, // minutes
  category: {
    type: String,
    enum: ['oil_change', 'engine_diagnostics', 'tire_service', 'ac_repair', 'brake_service', 'general_maintenance', 'body_work', 'electrical', 'custom'],
    default: 'custom',
  },
  isAvailable: { type: Boolean, default: true },
}, { _id: true, timestamps: false });

const reviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, default: '' },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });

const scheduleSchema = new mongoose.Schema({
  workingDays: {
    type: [String],
    enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
    default: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
  },
  openTime: { type: String, default: '09:00' },
  closeTime: { type: String, default: '18:00' },
  breakStart: { type: String, default: '13:00' },
  breakEnd: { type: String, default: '14:00' },
  slotDuration: { type: Number, default: 30, min: 15, max: 120 }, // minutes
  maxDailyBookings: { type: Number, default: 20 },
  closedDates: [{ type: Date }],
}, { _id: false });

const workshopSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Workshop name is required'],
      trim: true,
      maxlength: [100, 'Workshop name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      default: '',
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    experience: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    email: {
      type: String,
      default: '',
    },
    logo: {
      type: String,
      default: '',
    },
    images: [{
      type: String, // Cloudinary URLs or base64
    }],

    // Location
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [74.3587, 31.5204], // Default: Lahore
      },
    },

    // Services
    services: [serviceSchema],

    // Schedule
    schedule: {
      type: scheduleSchema,
      default: () => ({}),
    },

    // Ratings
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalRatings: {
      type: Number,
      default: 0,
    },
    reviews: [reviewSchema],

    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    setupCompleted: {
      type: Boolean,
      default: false,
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

// GeoJSON index for location-based queries
workshopSchema.index({ location: '2dsphere' });
workshopSchema.index({ city: 1, isActive: 1 });
workshopSchema.index({ rating: -1 });

const Workshop = mongoose.model('Workshop', workshopSchema);

module.exports = Workshop;
