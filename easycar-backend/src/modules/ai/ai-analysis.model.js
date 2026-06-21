/**
 * AI Analysis Model
 * Stores ML prediction results for each diagnostic session.
 */
const mongoose = require('mongoose');

const aiAnalysisSchema = new mongoose.Schema(
  {
    vehicleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    diagnosticId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Diagnostic',
    },
    // ML predictions
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high'],
      required: true,
    },
    predictedFailure: {
      type: String,
      enum: ['Engine', 'Cooling System', 'Fuel System', 'Ignition System', 'Transmission', 'Brakes', 'Electrical', 'Safety', 'Network', 'None'],
      default: 'None',
    },
    maintenanceRequired: {
      type: Boolean,
      default: false,
    },
    predictedHealthScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    confidenceScore: {
      type: Number,
      min: 0,
      max: 1,
    },
    // Features used for prediction
    features: {
      avgEngineTemp: Number,
      maxEngineTemp: Number,
      avgRpm: Number,
      rpmSpikeCount: Number,
      fuelLevelAvg: Number,
      dtcCount: Number,
      criticalDtcCount: Number,
      vehicleAge: Number,
      mileage: Number,
      idleRatio: Number,
      harshAccelerationScore: Number,
    },
    // Rule-based alerts that contributed
    ruleAlerts: [
      {
        rule: String,
        severity: String,
        message: String,
      },
    ],
    // Source of analysis
    source: {
      type: String,
      enum: ['ml', 'rule_based', 'hybrid'],
      default: 'hybrid',
    },
  },
  {
    timestamps: true,
    toJSON: { transform: (doc, ret) => { delete ret.__v; return ret; } },
  }
);

aiAnalysisSchema.index({ vehicleId: 1, createdAt: -1 });
aiAnalysisSchema.index({ userId: 1, createdAt: -1 });

const AIAnalysis = mongoose.model('AIAnalysis', aiAnalysisSchema);

module.exports = AIAnalysis;
