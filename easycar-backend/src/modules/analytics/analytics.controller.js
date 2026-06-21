/**
 * Analytics Controller — Business Intelligence Aggregation
 */
const Diagnostic = require('../diagnostics/diagnostic.model');
const AIAnalysis = require('../ai/ai-analysis.model');
const Vehicle = require('../vehicles/vehicle.model');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');

const getDTCFrequency = asyncHandler(async (req, res) => {
  const result = await Diagnostic.aggregate([
    { $unwind: '$errorCodes' },
    { $group: { _id: '$errorCodes.code', count: { $sum: 1 }, severity: { $first: '$errorCodes.severity' }, desc: { $first: '$errorCodes.desc' } } },
    { $sort: { count: -1 } },
    { $limit: 20 },
  ]);
  sendSuccess(res, { dtcFrequency: result });
});

const getRiskDistribution = asyncHandler(async (req, res) => {
  const result = await AIAnalysis.aggregate([
    { $group: { _id: '$riskLevel', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  const total = result.reduce((s, r) => s + r.count, 0);
  const distribution = result.map((r) => ({ riskLevel: r._id, count: r.count, percentage: total > 0 ? ((r.count / total) * 100).toFixed(1) : 0 }));
  sendSuccess(res, { riskDistribution: distribution, total });
});

const getAvgHealth = asyncHandler(async (req, res) => {
  const result = await AIAnalysis.aggregate([
    { $group: { _id: null, avgHealth: { $avg: '$predictedHealthScore' }, minHealth: { $min: '$predictedHealthScore' }, maxHealth: { $max: '$predictedHealthScore' }, count: { $sum: 1 } } },
  ]);
  sendSuccess(res, { healthStats: result[0] || { avgHealth: null, minHealth: null, maxHealth: null, count: 0 } });
});

const getFailureFrequency = asyncHandler(async (req, res) => {
  const result = await AIAnalysis.aggregate([
    { $match: { predictedFailure: { $ne: 'None' } } },
    { $group: { _id: '$predictedFailure', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);
  sendSuccess(res, { failureFrequency: result });
});

const getMaintenanceTrends = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const result = await AIAnalysis.aggregate([
    { $match: { createdAt: { $gte: thirtyDaysAgo } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, avgHealth: { $avg: '$predictedHealthScore' }, maintenanceNeeded: { $sum: { $cond: ['$maintenanceRequired', 1, 0] } }, totalAnalyses: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  sendSuccess(res, { trends: result });
});

const getWorkshopDemand = asyncHandler(async (req, res) => {
  const result = await AIAnalysis.aggregate([
    { $match: { maintenanceRequired: true } },
    { $group: { _id: '$predictedFailure', demandCount: { $sum: 1 } } },
    { $sort: { demandCount: -1 } },
  ]);
  const totalVehicles = await Vehicle.countDocuments({ isActive: true });
  const needingService = await AIAnalysis.countDocuments({ maintenanceRequired: true });
  sendSuccess(res, { workshopDemand: result, totalVehicles, vehiclesNeedingService: needingService });
});

module.exports = { getDTCFrequency, getRiskDistribution, getAvgHealth, getFailureFrequency, getMaintenanceTrends, getWorkshopDemand };
