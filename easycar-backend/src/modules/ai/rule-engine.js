/**
 * Rule-Based AI Engine
 * Deterministic alerts, DTC analysis, threshold checks, and maintenance recommendations.
 * Used as primary engine for immediate alerts and fallback when ML/LLM is unavailable.
 */
const { lookupDTC } = require('./dtc-database');

// ========================
// Threshold Definitions
// ========================
const THRESHOLDS = {
  engineTemp: { warning: 100, critical: 105, unit: '°C' },
  rpm: { warning: 6000, critical: 6500, unit: 'RPM' },
  fuelLevel: { alert: 10, warning: 15, unit: '%' },
  batteryVoltage: { low: 11.8, critical: 11.0, unit: 'V' },
  speed: { warning: 160, critical: 180, unit: 'km/h' },
  throttlePosition: { warning: 90, critical: 95, unit: '%' },
};

/**
 * Analyze diagnostic data against thresholds.
 * Returns array of alert objects.
 */
const analyzeThresholds = (diagnostic) => {
  const alerts = [];

  if (diagnostic.engineTemp != null) {
    if (diagnostic.engineTemp > THRESHOLDS.engineTemp.critical) {
      alerts.push({ type: 'engine_temp', severity: 'critical', message: `Engine temperature critically high at ${diagnostic.engineTemp}°C! Stop driving immediately.`, value: diagnostic.engineTemp, threshold: THRESHOLDS.engineTemp.critical });
    } else if (diagnostic.engineTemp > THRESHOLDS.engineTemp.warning) {
      alerts.push({ type: 'engine_temp', severity: 'warning', message: `Engine temperature elevated at ${diagnostic.engineTemp}°C. Monitor closely.`, value: diagnostic.engineTemp, threshold: THRESHOLDS.engineTemp.warning });
    }
  }

  if (diagnostic.rpm != null) {
    if (diagnostic.rpm > THRESHOLDS.rpm.critical) {
      alerts.push({ type: 'rpm', severity: 'critical', message: `RPM critically high at ${diagnostic.rpm}! Risk of engine damage.`, value: diagnostic.rpm, threshold: THRESHOLDS.rpm.critical });
    } else if (diagnostic.rpm > THRESHOLDS.rpm.warning) {
      alerts.push({ type: 'rpm', severity: 'warning', message: `RPM elevated at ${diagnostic.rpm}. Reduce engine load.`, value: diagnostic.rpm, threshold: THRESHOLDS.rpm.warning });
    }
  }

  if (diagnostic.fuelLevel != null) {
    if (diagnostic.fuelLevel < THRESHOLDS.fuelLevel.alert) {
      alerts.push({ type: 'fuel', severity: 'critical', message: `Fuel level critically low at ${diagnostic.fuelLevel}%! Refuel immediately.`, value: diagnostic.fuelLevel, threshold: THRESHOLDS.fuelLevel.alert });
    } else if (diagnostic.fuelLevel < THRESHOLDS.fuelLevel.warning) {
      alerts.push({ type: 'fuel', severity: 'warning', message: `Fuel level low at ${diagnostic.fuelLevel}%. Find a fuel station soon.`, value: diagnostic.fuelLevel, threshold: THRESHOLDS.fuelLevel.warning });
    }
  }

  if (diagnostic.batteryVoltage != null) {
    if (diagnostic.batteryVoltage < THRESHOLDS.batteryVoltage.critical) {
      alerts.push({ type: 'battery', severity: 'critical', message: `Battery voltage critically low at ${diagnostic.batteryVoltage}V! Alternator may be failing.`, value: diagnostic.batteryVoltage, threshold: THRESHOLDS.batteryVoltage.critical });
    } else if (diagnostic.batteryVoltage < THRESHOLDS.batteryVoltage.low) {
      alerts.push({ type: 'battery', severity: 'warning', message: `Battery voltage low at ${diagnostic.batteryVoltage}V. Check charging system.`, value: diagnostic.batteryVoltage, threshold: THRESHOLDS.batteryVoltage.low });
    }
  }

  return alerts;
};

/**
 * Analyze DTC codes and return enriched information.
 */
const analyzeDTCs = (dtcCodes) => {
  if (!dtcCodes || dtcCodes.length === 0) return { codes: [], summary: 'No diagnostic trouble codes detected.', overallSeverity: 'normal' };

  const analyzed = dtcCodes.map((dtc) => {
    const codeStr = typeof dtc === 'string' ? dtc : dtc.code;
    return lookupDTC(codeStr);
  });

  const criticalCount = analyzed.filter((c) => c.severity === 'critical').length;
  const warningCount = analyzed.filter((c) => c.severity === 'warning').length;

  let overallSeverity = 'normal';
  if (criticalCount > 0 || analyzed.length >= 4) overallSeverity = 'high_risk';
  else if (warningCount >= 2) overallSeverity = 'critical';
  else if (warningCount > 0) overallSeverity = 'warning';

  const affectedSystems = [...new Set(analyzed.map((c) => c.system))];

  return {
    codes: analyzed,
    summary: `${analyzed.length} DTC(s) detected. ${criticalCount} critical, ${warningCount} warning. Affected systems: ${affectedSystems.join(', ')}.`,
    overallSeverity,
    criticalCount,
    warningCount,
    affectedSystems,
  };
};

/**
 * Calculate overall severity from thresholds + DTCs
 */
const calculateSeverity = (thresholdAlerts, dtcAnalysis) => {
  const hasCriticalAlert = thresholdAlerts.some((a) => a.severity === 'critical');
  const hasWarningAlert = thresholdAlerts.some((a) => a.severity === 'warning');
  const dtcSeverity = dtcAnalysis.overallSeverity;

  if (hasCriticalAlert || dtcSeverity === 'high_risk') return 'high_risk';
  if (dtcSeverity === 'critical') return 'critical';
  if (hasWarningAlert || dtcSeverity === 'warning') return 'warning';
  return 'normal';
};

/**
 * Generate rule-based health score from diagnostic data.
 */
const calculateRuleBasedHealth = (diagnostic, dtcAnalysis) => {
  let score = 100;

  // Temperature penalties
  if (diagnostic.engineTemp != null) {
    if (diagnostic.engineTemp > 105) score -= 30;
    else if (diagnostic.engineTemp > 100) score -= 15;
    else if (diagnostic.engineTemp > 95) score -= 5;
  }

  // RPM penalties
  if (diagnostic.rpm != null) {
    if (diagnostic.rpm > 6500) score -= 20;
    else if (diagnostic.rpm > 6000) score -= 10;
  }

  // Fuel penalties
  if (diagnostic.fuelLevel != null) {
    if (diagnostic.fuelLevel < 10) score -= 15;
    else if (diagnostic.fuelLevel < 15) score -= 5;
  }

  // Battery penalties
  if (diagnostic.batteryVoltage != null) {
    if (diagnostic.batteryVoltage < 11.0) score -= 25;
    else if (diagnostic.batteryVoltage < 11.8) score -= 10;
  }

  // DTC penalties
  if (dtcAnalysis.criticalCount) score -= dtcAnalysis.criticalCount * 15;
  if (dtcAnalysis.warningCount) score -= dtcAnalysis.warningCount * 8;

  return Math.max(0, Math.min(100, score));
};

/**
 * Generate a rule-based chat response for a user query.
 * Used as fallback when LLM is unavailable.
 */
const generateRuleBasedResponse = (intent, context) => {
  const { latestDiagnostic, latestAnalysis, dtcCodes } = context;

  switch (intent) {
    case 'dtc_query': {
      if (!dtcCodes || dtcCodes.length === 0) {
        return 'No diagnostic trouble codes are currently stored for your vehicle. Connect your OBD-II device and run a scan to check for any issues.';
      }
      const analysis = analyzeDTCs(dtcCodes);
      let response = `📋 **DTC Analysis Report**\n\n${analysis.summary}\n\n`;
      analysis.codes.forEach((c) => {
        response += `**${c.code}** — ${c.desc}\n`;
        response += `• Severity: ${c.severity.toUpperCase()}\n`;
        response += `• System: ${c.system}\n`;
        response += `• Likely Causes: ${c.causes.join(', ')}\n`;
        response += `• Recommended Fix: ${c.repair}\n`;
        response += `• Est. Cost: ${c.cost}\n\n`;
      });
      return response;
    }

    case 'live_data': {
      if (!latestDiagnostic) {
        return 'No live diagnostic data available. Please connect your OBD-II device to get real-time readings from your vehicle.';
      }
      const d = latestDiagnostic;
      let response = '📊 **Live Vehicle Data**\n\n';
      if (d.rpm != null) response += `• Engine RPM: ${d.rpm} RPM\n`;
      if (d.engineTemp != null) response += `• Engine Temp: ${d.engineTemp}°C\n`;
      if (d.speed != null) response += `• Speed: ${d.speed} km/h\n`;
      if (d.fuelLevel != null) response += `• Fuel Level: ${d.fuelLevel}%\n`;
      if (d.throttlePosition != null) response += `• Throttle: ${d.throttlePosition}%\n`;
      if (d.batteryVoltage != null) response += `• Battery: ${d.batteryVoltage}V\n`;

      const alerts = analyzeThresholds(d);
      if (alerts.length > 0) {
        response += '\n⚠️ **Active Alerts:**\n';
        alerts.forEach((a) => { response += `• [${a.severity.toUpperCase()}] ${a.message}\n`; });
      } else {
        response += '\n✅ All readings within normal parameters.';
      }
      return response;
    }

    case 'risk_query': {
      if (!latestAnalysis) {
        return 'No AI risk analysis available yet. Connect your OBD-II device and run diagnostics to get a risk assessment.';
      }
      const a = latestAnalysis;
      let response = '🔮 **AI Risk Analysis**\n\n';
      response += `• Risk Level: **${(a.riskLevel || 'unknown').toUpperCase()}**\n`;
      response += `• Predicted Health Score: **${a.predictedHealthScore || 'N/A'}/100**\n`;
      response += `• Predicted Failure: **${a.predictedFailure || 'None'}**\n`;
      response += `• Maintenance Required: **${a.maintenanceRequired ? 'Yes' : 'No'}**\n`;
      response += `• Confidence: **${a.confidenceScore ? (a.confidenceScore * 100).toFixed(0) + '%' : 'N/A'}**\n`;
      if (a.predictedFailure && a.predictedFailure !== 'None') {
        response += `\n🔧 **Recommendation:** Schedule a ${a.predictedFailure} inspection as soon as possible.`;
      }
      return response;
    }

    case 'greeting':
      return "👋 Hello! I'm your EasyCar AI Automotive Assistant. I can help you with:\n\n• 🔍 Diagnosing DTC error codes\n• 📊 Interpreting live vehicle data\n• 🔮 Understanding AI risk predictions\n• 🔧 Maintenance recommendations\n• 🚗 General automotive questions\n\nHow can I assist you today?";

    default:
      return "I'm your EasyCar AI assistant specialized in automotive diagnostics and maintenance. I can help analyze your vehicle's DTC codes, interpret live sensor data, explain risk predictions, and provide repair recommendations. Please connect your OBD-II device for personalized insights, or ask me any car-related question!";
  }
};

module.exports = {
  THRESHOLDS,
  analyzeThresholds,
  analyzeDTCs,
  calculateSeverity,
  calculateRuleBasedHealth,
  generateRuleBasedResponse,
};
