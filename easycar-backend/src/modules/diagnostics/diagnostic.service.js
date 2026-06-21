/**
 * Diagnostic Service
 * Threshold analysis, feature extraction, aggregation, and alert triggering.
 */
const Diagnostic = require('./diagnostic.model');
const Vehicle = require('../vehicles/vehicle.model');
const Notification = require('../notifications/notification.model');
const { analyzeThresholds, analyzeDTCs, calculateSeverity, calculateRuleBasedHealth } = require('../ai/rule-engine');
const mlClient = require('../ai/ml-client');
const AIAnalysis = require('../ai/ai-analysis.model');
const { logger } = require('../../utils/logger');

/**
 * Process incoming diagnostic data: thresholds, alerts, ML prediction, health update.
 */
const processDiagnostic = async (diagnostic, userId) => {
  try {
    // 1. Run threshold analysis
    const thresholdAlerts = analyzeThresholds(diagnostic);

    // 2. Analyze DTCs
    const dtcCodes = (diagnostic.errorCodes || []).map((e) => (typeof e === 'string' ? e : e.code));
    const dtcAnalysis = analyzeDTCs(dtcCodes);

    // 3. Calculate severity
    const severity = calculateSeverity(thresholdAlerts, dtcAnalysis);
    diagnostic.severityLevel = severity;
    diagnostic.alerts = thresholdAlerts;

    // 4. Create notifications for threshold breaches
    if (thresholdAlerts.length > 0) {
      await triggerAlerts(userId, thresholdAlerts);
    }

    // 5. Extract ML features and call ML service
    let mlResult = null;
    if (diagnostic.vehicleId) {
      const features = await extractMLFeatures(diagnostic.vehicleId, diagnostic);
      if (features) {
        mlResult = await mlClient.predict(features);
      }
    }

    // 6. If ML fails, use rule-based health
    const healthScore = mlResult
      ? mlResult.predictedHealthScore
      : calculateRuleBasedHealth(diagnostic, dtcAnalysis);

    // 7. Store AI analysis
    let analysisId = null;
    if (diagnostic.vehicleId) {
      const analysisData = {
        vehicleId: diagnostic.vehicleId,
        userId,
        diagnosticId: diagnostic._id,
        riskLevel: mlResult ? mlResult.riskLevel : (severity === 'high_risk' || severity === 'critical' ? 'high' : severity === 'warning' ? 'medium' : 'low'),
        predictedFailure: mlResult ? mlResult.predictedFailure : 'None',
        maintenanceRequired: mlResult ? mlResult.maintenanceRequired : (severity === 'critical' || severity === 'high_risk'),
        predictedHealthScore: healthScore,
        confidenceScore: mlResult ? mlResult.confidenceScore : 0.6,
        ruleAlerts: thresholdAlerts.map((a) => ({ rule: a.type, severity: a.severity, message: a.message })),
        source: mlResult ? 'hybrid' : 'rule_based',
      };

      const analysis = await AIAnalysis.create(analysisData);
      analysisId = analysis._id;

      // 8. Update vehicle ML fields
      await Vehicle.findByIdAndUpdate(diagnostic.vehicleId, {
        healthScore,
        mlHealthScore: healthScore,
        mlRiskLevel: analysisData.riskLevel,
        mlPredictedFailure: analysisData.predictedFailure,
        mlConfidence: analysisData.confidenceScore,
        mlLastUpdated: new Date(),
        lastDiagnosticDate: new Date(),
      });
    }

    return { severity, alerts: thresholdAlerts, dtcAnalysis, healthScore, mlResult, analysisId };
  } catch (err) {
    logger.error(`Diagnostic processing error: ${err.message}`);
    return { severity: 'normal', alerts: [], dtcAnalysis: { codes: [], summary: '' }, healthScore: null, mlResult: null };
  }
};

/**
 * Extract ML features from vehicle diagnostic history
 */
const extractMLFeatures = async (vehicleId, currentDiagnostic) => {
  try {
    // Get last 50 diagnostics for this vehicle
    const history = await Diagnostic.find({ vehicleId })
      .sort({ scanDate: -1 })
      .limit(50)
      .lean();

    const all = currentDiagnostic ? [currentDiagnostic, ...history] : history;
    if (all.length === 0) return null;

    const temps = all.filter((d) => d.engineTemp != null).map((d) => d.engineTemp);
    const rpms = all.filter((d) => d.rpm != null).map((d) => d.rpm);
    const fuels = all.filter((d) => d.fuelLevel != null).map((d) => d.fuelLevel);
    const speeds = all.filter((d) => d.speed != null).map((d) => d.speed);

    // Get vehicle info
    const vehicle = await Vehicle.findById(vehicleId).lean();
    const vehicleAge = vehicle?.year ? (new Date().getFullYear() - parseInt(vehicle.year)) : 3;

    // Collect all DTCs
    const allDTCs = all.flatMap((d) => (d.errorCodes || []).map((e) => (typeof e === 'string' ? e : e.code)));
    const criticalDTCs = all.flatMap((d) => (d.errorCodes || []).filter((e) => e.severity === 'critical'));

    // Idle detection (RPM < 900)
    const idleCount = rpms.filter((r) => r < 900).length;
    const idleRatio = rpms.length > 0 ? idleCount / rpms.length : 0.3;

    // Harsh acceleration (RPM jumps > 2000 between readings)
    let harshCount = 0;
    for (let i = 1; i < rpms.length; i++) {
      if (rpms[i - 1] - rpms[i] > 2000 || rpms[i] - rpms[i - 1] > 2000) harshCount++;
    }
    const harshAccelerationScore = rpms.length > 1 ? harshCount / (rpms.length - 1) : 0;

    // RPM spike count (> 5000)
    const rpmSpikeCount = rpms.filter((r) => r > 5000).length;

    const avg = (arr) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    return {
      avg_engine_temp: parseFloat(avg(temps).toFixed(1)),
      max_engine_temp: temps.length > 0 ? Math.max(...temps) : 0,
      avg_rpm: parseFloat(avg(rpms).toFixed(1)),
      rpm_spike_count: rpmSpikeCount,
      fuel_level_avg: parseFloat(avg(fuels).toFixed(1)),
      dtc_count: allDTCs.length,
      critical_dtc_count: criticalDTCs.length,
      vehicle_age: vehicleAge,
      mileage: vehicle?.mileage || 0,
      idle_ratio: parseFloat(idleRatio.toFixed(3)),
      harsh_acceleration_score: parseFloat(harshAccelerationScore.toFixed(3)),
    };
  } catch (err) {
    logger.error(`Feature extraction error: ${err.message}`);
    return null;
  }
};

/**
 * Get aggregated vehicle diagnostic summary
 */
const getVehicleSummary = async (vehicleId) => {
  const history = await Diagnostic.find({ vehicleId }).sort({ scanDate: -1 }).limit(100).lean();
  if (history.length === 0) return null;

  const latest = history[0];
  const temps = history.filter((d) => d.engineTemp != null).map((d) => d.engineTemp);
  const rpms = history.filter((d) => d.rpm != null).map((d) => d.rpm);
  const fuels = history.filter((d) => d.fuelLevel != null).map((d) => d.fuelLevel);

  const avg = (arr) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : null;

  return {
    totalScans: history.length,
    latestScan: latest.scanDate,
    averages: {
      engineTemp: avg(temps) ? parseFloat(avg(temps).toFixed(1)) : null,
      rpm: avg(rpms) ? parseFloat(avg(rpms).toFixed(0)) : null,
      fuelLevel: avg(fuels) ? parseFloat(avg(fuels).toFixed(1)) : null,
    },
    peaks: {
      maxTemp: temps.length > 0 ? Math.max(...temps) : null,
      maxRpm: rpms.length > 0 ? Math.max(...rpms) : null,
    },
    dtcCount: history.reduce((sum, d) => sum + (d.errorCodes?.length || 0), 0),
    alertCount: history.reduce((sum, d) => sum + (d.alerts?.length || 0), 0),
  };
};

/**
 * Trigger notification alerts for the user
 */
const triggerAlerts = async (userId, alerts) => {
  const notifications = alerts.map((alert) => ({
    userId,
    title: `${alert.severity === 'critical' ? '🚨' : '⚠️'} ${alert.type.replace('_', ' ').toUpperCase()} Alert`,
    message: alert.message,
    type: alert.severity === 'critical' ? 'alert' : 'warning',
    icon: alert.type === 'fuel' ? 'water' : alert.type === 'battery' ? 'battery-charging' : 'warning',
  }));

  await Notification.insertMany(notifications);
  logger.info(`Created ${notifications.length} alert notifications for user ${userId}`);
};

module.exports = { processDiagnostic, extractMLFeatures, getVehicleSummary, triggerAlerts };
