/**
 * Diagnostic Controller — Real OBD-II Data Only
 * No mock data. No fallback values. Real sensor readings only.
 */
const Diagnostic = require('./diagnostic.model');
const Vehicle = require('../vehicles/vehicle.model');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');
const { processDiagnostic, getVehicleSummary } = require('./diagnostic.service');

/**
 * @route   POST /api/diagnostics
 * @desc    Ingest real-time OBD-II diagnostic data (called every 3-5s by mobile app)
 * @access  Private
 */
const submitDiagnostic = asyncHandler(async (req, res) => {
  const { vehicleId, engineTemp, rpm, speed, fuelLevel, throttlePosition, batteryVoltage, rawPIDs, errorCodes, device } = req.body;

  // Validate — must have at least one real sensor reading
  const hasData = engineTemp != null || rpm != null || speed != null || fuelLevel != null || throttlePosition != null || batteryVoltage != null;
  if (!hasData && (!errorCodes || errorCodes.length === 0)) {
    return sendError(res, 'No sensor data provided. Real OBD-II readings required.', 400);
  }

  // Validate device
  if (device && device.deviceId) {
    // If vehicle is specified, verify ownership
    if (vehicleId) {
      const vehicle = await Vehicle.findOne({ _id: vehicleId, userId: req.user.id, isActive: true });
      if (!vehicle) {
        return sendError(res, 'Vehicle not found or not owned by you', 403);
      }
    }
  }

  // Build liveData array for backward compatibility
  const liveData = [];
  if (rpm != null) liveData.push({ icon: 'speedometer', label: 'Engine RPM', value: String(rpm), unit: 'RPM' });
  if (engineTemp != null) liveData.push({ icon: 'thermometer', label: 'Engine Temp', value: String(engineTemp), unit: '°C' });
  if (batteryVoltage != null) liveData.push({ icon: 'flash', label: 'Battery Voltage', value: String(batteryVoltage), unit: 'V' });
  if (fuelLevel != null) liveData.push({ icon: 'water', label: 'Fuel Level', value: String(fuelLevel), unit: '%' });
  if (speed != null) liveData.push({ icon: 'car-sport', label: 'Speed', value: String(speed), unit: 'km/h' });
  if (throttlePosition != null) liveData.push({ icon: 'analytics', label: 'Throttle', value: String(throttlePosition), unit: '%' });

  const diagnostic = await Diagnostic.create({
    userId: req.user.id,
    vehicleId: vehicleId || null,
    engineTemp: engineTemp ?? null,
    rpm: rpm ?? null,
    speed: speed ?? null,
    fuelLevel: fuelLevel ?? null,
    throttlePosition: throttlePosition ?? null,
    batteryVoltage: batteryVoltage ?? null,
    rawPIDs: rawPIDs || [],
    liveData,
    errorCodes: (errorCodes || []).map((e) => typeof e === 'string' ? { code: e, desc: '', severity: 'info' } : e),
    device: device || {},
  });

  // Process: thresholds, ML, health update, alerts
  const result = await processDiagnostic(diagnostic, req.user.id);

  // Update the diagnostic with processing results
  diagnostic.severityLevel = result.severity;
  diagnostic.alerts = result.alerts;
  diagnostic.aiAnalysisId = result.analysisId || null;
  await diagnostic.save();

  // Phase 5 & 6: Generate Real-Time Notifications
  const notificationService = require('../notifications/notification.service');
  
  if (result.alerts && result.alerts.length > 0) {
    for (const alert of result.alerts) {
      if (alert.severity === 'high_risk' || alert.severity === 'critical' || alert.severity === 'warning') {
        await notificationService.notifyDiagnosticAlert(req.user.id, alert.type, alert.message, alert.severity, vehicleId);
      }
    }
  }

  if (result.mlResult && result.mlResult.predictions) {
    for (const pred of result.mlResult.predictions) {
      if (pred.probability > 0.7) {
        await notificationService.notifyAIPrediction(req.user.id, `AI Alert: High probability of ${pred.issue} detected in the near future.`, vehicleId);
      }
    }
  }

  sendSuccess(res, {
    diagnosticId: diagnostic._id,
    severity: result.severity,
    alerts: result.alerts,
    healthScore: result.healthScore,
    mlResult: result.mlResult,
    dtcSummary: result.dtcAnalysis?.summary || null,
  }, 'Diagnostic data processed', 201);
});

/**
 * @route   POST /api/diagnostics/scan
 * @desc    Create a new diagnostic scan (legacy endpoint)
 * @access  Private
 */
const createScan = asyncHandler(async (req, res) => {
  const { vehicleId, liveData, errorCodes, device, engineTemp, rpm, speed, fuelLevel, throttlePosition, batteryVoltage } = req.body;

  if ((!liveData || liveData.length === 0) && engineTemp == null && rpm == null) {
    return sendError(res, 'No diagnostic data provided. Connect your OBD-II device for real readings.', 400);
  }

  const diagnostic = await Diagnostic.create({
    userId: req.user.id,
    vehicleId: vehicleId || null,
    engineTemp: engineTemp ?? null,
    rpm: rpm ?? null,
    speed: speed ?? null,
    fuelLevel: fuelLevel ?? null,
    throttlePosition: throttlePosition ?? null,
    batteryVoltage: batteryVoltage ?? null,
    liveData: liveData || [],
    errorCodes: errorCodes || [],
    device: device || {},
  });

  const result = await processDiagnostic(diagnostic, req.user.id);
  diagnostic.severityLevel = result.severity;
  diagnostic.alerts = result.alerts;
  await diagnostic.save();

  sendSuccess(res, { diagnostic, analysis: { severity: result.severity, healthScore: result.healthScore, alerts: result.alerts } }, 'Scan completed', 201);
});

/**
 * @route   GET /api/diagnostics
 * @desc    Get all diagnostic scans for current user
 * @access  Private
 */
const getDiagnostics = asyncHandler(async (req, res) => {
  const diagnostics = await Diagnostic.find({ userId: req.user.id })
    .sort({ scanDate: -1 })
    .limit(20);

  sendSuccess(res, { diagnostics });
});

/**
 * @route   GET /api/diagnostics/latest
 * @desc    Get latest diagnostic — NO MOCK DATA
 * @access  Private
 */
const getLatestDiagnostic = asyncHandler(async (req, res) => {
  const diagnostic = await Diagnostic.findOne({ userId: req.user.id })
    .sort({ scanDate: -1 });

  if (!diagnostic) {
    return sendSuccess(res, {
      connected: false,
      message: 'No vehicle connected yet. Please connect your OBD-II device.',
      liveData: [],
      errorCodes: [],
      device: null,
    });
  }

  sendSuccess(res, {
    connected: true,
    liveData: diagnostic.liveData,
    errorCodes: diagnostic.errorCodes,
    device: diagnostic.device,
    engineTemp: diagnostic.engineTemp,
    rpm: diagnostic.rpm,
    speed: diagnostic.speed,
    fuelLevel: diagnostic.fuelLevel,
    throttlePosition: diagnostic.throttlePosition,
    batteryVoltage: diagnostic.batteryVoltage,
    severityLevel: diagnostic.severityLevel,
    alerts: diagnostic.alerts,
    scanDate: diagnostic.scanDate,
  });
});

/**
 * @route   GET /api/diagnostics/vehicle/:vehicleId/history
 * @desc    Get diagnostic history for a specific vehicle
 * @access  Private
 */
const getVehicleHistory = asyncHandler(async (req, res) => {
  const diagnostics = await Diagnostic.find({
    vehicleId: req.params.vehicleId,
    userId: req.user.id,
  }).sort({ scanDate: -1 }).limit(100);

  sendSuccess(res, { diagnostics, count: diagnostics.length });
});

/**
 * @route   GET /api/diagnostics/vehicle/:vehicleId/summary
 * @desc    Get aggregated diagnostic summary for a vehicle
 * @access  Private
 */
const getVehicleDiagnosticSummary = asyncHandler(async (req, res) => {
  const summary = await getVehicleSummary(req.params.vehicleId);
  if (!summary) {
    return sendSuccess(res, { message: 'No diagnostic data available for this vehicle.' });
  }
  sendSuccess(res, { summary });
});

/**
 * @route   GET /api/diagnostics/:id
 * @desc    Get diagnostic by ID
 * @access  Private
 */
const getDiagnosticById = asyncHandler(async (req, res) => {
  const diagnostic = await Diagnostic.findById(req.params.id);
  if (!diagnostic) return sendError(res, 'Diagnostic scan not found', 404);
  if (req.user.role !== 'admin' && diagnostic.userId.toString() !== req.user.id) return sendError(res, 'Not authorized', 403);
  sendSuccess(res, { diagnostic });
});

/**
 * @route   DELETE /api/diagnostics/:id
 * @desc    Delete a diagnostic scan
 * @access  Private
 */
const deleteDiagnostic = asyncHandler(async (req, res) => {
  const diagnostic = await Diagnostic.findById(req.params.id);
  if (!diagnostic) return sendError(res, 'Diagnostic scan not found', 404);
  if (req.user.role !== 'admin' && diagnostic.userId.toString() !== req.user.id) return sendError(res, 'Not authorized', 403);
  await Diagnostic.findByIdAndDelete(req.params.id);
  sendSuccess(res, null, 'Diagnostic scan deleted');
});

module.exports = { submitDiagnostic, createScan, getDiagnostics, getLatestDiagnostic, getVehicleHistory, getVehicleDiagnosticSummary, getDiagnosticById, deleteDiagnostic };
