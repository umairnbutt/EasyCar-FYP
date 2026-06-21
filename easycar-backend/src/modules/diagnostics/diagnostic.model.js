/**
 * Diagnostic Model — Extended for Real OBD-II Data
 * Stores raw sensor readings, aggregated metrics, DTC codes, and AI analysis references.
 */
const mongoose = require('mongoose');

const diagnosticSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
    },
    source: {
      type: String,
      enum: ['bluetooth', 'wifi', 'simulator'],
      default: 'bluetooth',
    },
    // Real OBD-II sensor readings
    engineTemp: { type: Number, default: null },
    rpm: { type: Number, default: null },
    speed: { type: Number, default: null },
    fuelLevel: { type: Number, default: null },
    throttlePosition: { type: Number, default: null },
    batteryVoltage: { type: Number, default: null },
    // Raw PID data from OBD-II
    rawPIDs: [
      {
        pid: { type: String },
        name: { type: String },
        value: { type: Number },
        unit: { type: String },
        rawHex: { type: String },
      },
    ],
    // Legacy liveData format (kept for backward compat)
    liveData: [
      {
        icon: { type: String },
        label: { type: String },
        value: { type: String },
        unit: { type: String },
      },
    ],
    // DTC error codes
    errorCodes: [
      {
        code: { type: String },
        desc: { type: String },
        severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'info' },
        system: { type: String },
      },
    ],
    // Aggregated metrics (computed from history)
    aggregatedMetrics: {
      avgEngineTemp: { type: Number, default: null },
      maxEngineTemp: { type: Number, default: null },
      avgRpm: { type: Number, default: null },
      rpmSpikeCount: { type: Number, default: 0 },
      fuelLevelAvg: { type: Number, default: null },
      idleRatio: { type: Number, default: null },
      harshAccelerationScore: { type: Number, default: 0 },
    },
    // Device info
    device: {
      name: { type: String, default: '' },
      signal: { type: String, default: '' },
      deviceId: { type: String, default: '' },
    },
    // Severity assessment
    severityLevel: {
      type: String,
      enum: ['normal', 'warning', 'critical', 'high_risk'],
      default: 'normal',
    },
    // Threshold alerts triggered
    alerts: [
      {
        type: { type: String },
        message: { type: String },
        severity: { type: String },
        value: { type: Number },
        threshold: { type: Number },
      },
    ],
    // AI analysis reference
    aiAnalysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIAnalysis',
    },
    scanDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: (doc, ret) => { delete ret.__v; return ret; } },
  }
);

// Compound index for efficient queries
diagnosticSchema.index({ userId: 1, vehicleId: 1, scanDate: -1 });
diagnosticSchema.index({ vehicleId: 1, scanDate: -1 });

const Diagnostic = mongoose.model('Diagnostic', diagnosticSchema);

module.exports = Diagnostic;
