/**
 * Vehicle Controller — No Fake Defaults
 * Health scores come from ML. No auto-created vehicles with mock data.
 */
const Vehicle = require('./vehicle.model');
const AIAnalysis = require('../ai/ai-analysis.model');
const Diagnostic = require('../diagnostics/diagnostic.model');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');

/**
 * @route   GET /api/vehicles/my
 * @desc    Get current user's vehicles — NO MOCK DATA
 * @access  Private
 */
const getMyVehicles = asyncHandler(async (req, res) => {
  const vehicles = await Vehicle.find({ userId: req.user.id, isActive: true });

  if (vehicles.length === 0) {
    return sendSuccess(res, {
      healthScore: null,
      car: { make: '', model: '', year: '', displayName: 'No vehicle registered' },
      statusGrid: [],
      alert: null,
      recentActivities: [],
      nextMaintenance: null,
      vehicles: [],
      mlAnalysis: null,
      message: 'No vehicles registered yet. Add your vehicle to get started.',
    });
  }

  const v = vehicles[0];

  // Get latest ML analysis
  let mlAnalysis = null;
  const latestAnalysis = await AIAnalysis.findOne({ vehicleId: v._id }).sort({ createdAt: -1 }).lean();
  if (latestAnalysis) {
    mlAnalysis = {
      riskLevel: latestAnalysis.riskLevel,
      predictedFailure: latestAnalysis.predictedFailure,
      maintenanceRequired: latestAnalysis.maintenanceRequired,
      predictedHealthScore: latestAnalysis.predictedHealthScore,
      confidenceScore: latestAnalysis.confidenceScore,
      source: latestAnalysis.source,
      updatedAt: latestAnalysis.createdAt,
    };
  }

  // Get latest diagnostic for live data
  const latestDiag = await Diagnostic.findOne({ vehicleId: v._id }).sort({ scanDate: -1 }).lean();
  let liveData = null;
  if (latestDiag) {
    liveData = {
      rpm: latestDiag.rpm,
      engineTemp: latestDiag.engineTemp,
      fuelLevel: latestDiag.fuelLevel,
      speed: latestDiag.speed,
      batteryVoltage: latestDiag.batteryVoltage,
      scanDate: latestDiag.scanDate,
    };
  }

  // Build status grid from real data
  const statusGrid = [];
  if (latestDiag) {
    if (latestDiag.engineTemp != null) {
      const tempOk = latestDiag.engineTemp < 100;
      statusGrid.push({ icon: 'thermometer', label: 'Engine', value: tempOk ? 'Normal' : latestDiag.engineTemp > 105 ? 'Critical' : 'Warm', color: tempOk ? '#a3e635' : '#fb923c', bg: tempOk ? 'rgba(132,204,22,0.15)' : 'rgba(249,115,22,0.15)' });
    }
    if (latestDiag.batteryVoltage != null) {
      const batOk = latestDiag.batteryVoltage > 11.8;
      statusGrid.push({ icon: 'battery-charging', label: 'Battery', value: batOk ? 'Good' : 'Low', color: batOk ? '#a3e635' : '#fb923c', bg: batOk ? 'rgba(132,204,22,0.15)' : 'rgba(249,115,22,0.15)' });
    }
    if (latestDiag.fuelLevel != null) {
      const fuelOk = latestDiag.fuelLevel > 15;
      statusGrid.push({ icon: 'water', label: 'Fuel', value: fuelOk ? `${latestDiag.fuelLevel}%` : 'Low', color: fuelOk ? '#22d3ee' : '#ef4444', bg: fuelOk ? 'rgba(6,182,212,0.15)' : 'rgba(239,68,68,0.15)' });
    }
  }

  // Build alert from latest diagnostic alerts
  let alertData = null;
  if (latestDiag?.alerts?.length > 0) {
    const topAlert = latestDiag.alerts[0];
    const scanTime = new Date(latestDiag.scanDate);
    const diffMs = Date.now() - scanTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const timeAgo = diffMins < 1 ? 'Just now' : diffMins < 60 ? `${diffMins}m ago` : diffMins < 1440 ? `${Math.floor(diffMins / 60)}h ago` : `${Math.floor(diffMins / 1440)}d ago`;
    alertData = { message: topAlert.message, time: timeAgo };
  } else if (v.alert?.message) {
    alertData = v.alert;
  }

  sendSuccess(res, {
    healthScore: v.mlHealthScore || v.healthScore || null,
    car: { make: v.make, model: v.model, year: v.year, displayName: v.displayName || `${v.make} ${v.model} ${v.year}` },
    statusGrid: statusGrid.length > 0 ? statusGrid : v.statusGrid || [],
    alert: alertData,
    recentActivities: v.recentActivities || [],
    nextMaintenance: v.nextMaintenance?.daysUntil ? v.nextMaintenance : null,
    vehicles,
    mlAnalysis,
    liveData,
  });
});

/**
 * @route   GET /api/vehicles
 * @desc    Get all vehicles (admin) or user's vehicles
 * @access  Private
 */
const getVehicles = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { userId: req.user.id };
  const vehicles = await Vehicle.find({ ...filter, isActive: true }).populate('userId', 'name email');
  sendSuccess(res, { vehicles });
});

/**
 * @route   GET /api/vehicles/:id
 * @desc    Get vehicle by ID
 * @access  Private
 */
const getVehicleById = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) return sendError(res, 'Vehicle not found', 404);
  if (req.user.role !== 'admin' && vehicle.userId.toString() !== req.user.id) return sendError(res, 'Not authorized', 403);
  sendSuccess(res, { vehicle });
});

/**
 * @route   POST /api/vehicles
 * @desc    Add a new vehicle — NO FAKE DEFAULTS
 * @access  Private
 */
const createVehicle = asyncHandler(async (req, res) => {
  const { make, model, year, mileage } = req.body;
  if (!make || !model || !year) return sendError(res, 'Make, model, and year are required', 400);

  const vehicle = await Vehicle.create({
    userId: req.user.id,
    make,
    model,
    year,
    mileage: mileage || 0,
    healthScore: null,
    statusGrid: [],
    nextMaintenance: null,
  });

  sendSuccess(res, { vehicle }, 'Vehicle added successfully', 201);
});

/**
 * @route   PUT /api/vehicles/:id
 * @desc    Update vehicle
 * @access  Private
 */
const updateVehicle = asyncHandler(async (req, res) => {
  let vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) return sendError(res, 'Vehicle not found', 404);
  if (req.user.role !== 'admin' && vehicle.userId.toString() !== req.user.id) return sendError(res, 'Not authorized', 403);

  vehicle = await Vehicle.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  sendSuccess(res, { vehicle }, 'Vehicle updated successfully');
});

/**
 * @route   DELETE /api/vehicles/:id
 * @desc    Soft-delete vehicle
 * @access  Private
 */
const deleteVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) return sendError(res, 'Vehicle not found', 404);
  if (req.user.role !== 'admin' && vehicle.userId.toString() !== req.user.id) return sendError(res, 'Not authorized', 403);
  vehicle.isActive = false;
  await vehicle.save();
  sendSuccess(res, null, 'Vehicle removed successfully');
});

module.exports = { getMyVehicles, getVehicles, getVehicleById, createVehicle, updateVehicle, deleteVehicle };
