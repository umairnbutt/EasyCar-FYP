/**
 * Vehicle Model — Extended with ML Fields
 * Health score now comes from ML prediction, not hardcoded.
 */
const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    make: {
      type: String,
      required: [true, 'Vehicle make is required'],
      trim: true,
    },
    model: {
      type: String,
      required: [true, 'Vehicle model is required'],
      trim: true,
    },
    year: {
      type: String,
      required: [true, 'Vehicle year is required'],
    },
    displayName: {
      type: String,
      default: '',
    },
    // ML-computed health score (null until ML runs)
    healthScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    // ML prediction fields
    mlHealthScore: { type: Number, default: null },
    mlRiskLevel: {
      type: String,
      enum: ['low', 'medium', 'high', null],
      default: null,
    },
    mlPredictedFailure: { type: String, default: null },
    mlConfidence: { type: Number, default: null },
    mlLastUpdated: { type: Date, default: null },
    // Vehicle details
    mileage: { type: Number, default: 0 },
    obdDeviceId: { type: String, default: '' },
    lastDiagnosticDate: { type: Date, default: null },
    // Status grid (populated from real diagnostic data)
    statusGrid: [
      {
        icon: { type: String, default: 'speedometer' },
        label: { type: String },
        value: { type: String },
        color: { type: String },
        bg: { type: String },
      },
    ],
    alert: {
      message: { type: String, default: '' },
      time: { type: String, default: '' },
    },
    nextMaintenance: {
      daysUntil: { type: Number, default: null },
      description: { type: String, default: '' },
    },
    recentActivities: [
      {
        icon: { type: String },
        title: { type: String },
        desc: { type: String },
        date: { type: String },
        status: { type: String, enum: ['completed', 'scheduled', 'in-progress'], default: 'completed' },
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, transform: (doc, ret) => { delete ret.__v; return ret; } },
  }
);

// Pre-save: generate displayName
vehicleSchema.pre('save', function () {
  if (this.make && this.model && this.year) {
    this.displayName = `${this.make} ${this.model} ${this.year}`;
  }
});

const Vehicle = mongoose.model('Vehicle', vehicleSchema);

module.exports = Vehicle;
