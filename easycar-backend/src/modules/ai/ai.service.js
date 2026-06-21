/**
 * AI Orchestration Service
 * Coordinates intent detection, context assembly, ML results, rule engine, and LLM.
 */
const Diagnostic = require('../diagnostics/diagnostic.model');
const Vehicle = require('../vehicles/vehicle.model');
const AIAnalysis = require('./ai-analysis.model');
const { detectIntent, extractDTCCodes } = require('./intent-detector');
const { callLLM } = require('./llm-provider');
const { generateRuleBasedResponse, analyzeDTCs } = require('./rule-engine');
const { lookupDTC } = require('./dtc-database');
const { logger } = require('../../utils/logger');

/**
 * Assemble vehicle context for the user (latest diagnostics + ML analysis)
 */
const assembleVehicleContext = async (userId) => {
  try {
    // Get user's primary vehicle
    const vehicle = await Vehicle.findOne({ userId, isActive: true }).lean();
    if (!vehicle) return null;

    // Get latest diagnostic
    const latestDiag = await Diagnostic.findOne({ userId, vehicleId: vehicle._id })
      .sort({ scanDate: -1 })
      .lean();

    // Get latest AI analysis
    const latestAnalysis = await AIAnalysis.findOne({ vehicleId: vehicle._id })
      .sort({ createdAt: -1 })
      .lean();

    // Get active DTCs from recent diagnostics
    const recentDiags = await Diagnostic.find({ userId, vehicleId: vehicle._id })
      .sort({ scanDate: -1 })
      .limit(5)
      .lean();

    const activeDTCs = [...new Set(
      recentDiags.flatMap((d) => (d.errorCodes || []).map((e) => (typeof e === 'string' ? e : e.code)))
    )];

    return {
      vehicleId: vehicle._id,
      vehicleName: vehicle.displayName || `${vehicle.make} ${vehicle.model} ${vehicle.year}`,
      rpm: latestDiag?.rpm || null,
      engineTemp: latestDiag?.engineTemp || null,
      fuelLevel: latestDiag?.fuelLevel || null,
      speed: latestDiag?.speed || null,
      batteryVoltage: latestDiag?.batteryVoltage || null,
      riskLevel: latestAnalysis?.riskLevel || vehicle.mlRiskLevel || null,
      predictedFailure: latestAnalysis?.predictedFailure || vehicle.mlPredictedFailure || null,
      healthScore: latestAnalysis?.predictedHealthScore || vehicle.healthScore || null,
      confidenceScore: latestAnalysis?.confidenceScore || null,
      maintenanceRequired: latestAnalysis?.maintenanceRequired || false,
      activeDTCs,
      latestDiagnostic: latestDiag,
      latestAnalysis,
    };
  } catch (err) {
    logger.error(`Context assembly error: ${err.message}`);
    return null;
  }
};

/**
 * Process a chat message through the hybrid AI pipeline.
 * Returns { reply, contextUsed, usedMLData, intent, provider }
 */
const processChat = async (userId, message) => {
  // 1. Detect intent
  const intent = detectIntent(message);
  logger.info(`Chat intent detected: ${intent}`);

  // 2. Assemble vehicle context
  const context = await assembleVehicleContext(userId);
  const contextUsed = context != null;
  const usedMLData = context?.latestAnalysis != null;

  // 3. For DTC queries, check for specific codes in message
  if (intent === 'dtc_query') {
    const codes = extractDTCCodes(message);
    if (codes.length > 0) {
      // Direct DTC lookup — rule engine is authoritative
      const results = codes.map((code) => lookupDTC(code));
      let reply = `📋 **DTC Code Analysis**\n\n`;
      results.forEach((r) => {
        reply += `**${r.code}** — ${r.desc}\n`;
        reply += `• Severity: ${r.severity.toUpperCase()}\n`;
        reply += `• System: ${r.system}\n`;
        reply += `• Likely Causes: ${(r.causes || []).join(', ')}\n`;
        reply += `• Recommended Fix: ${r.repair}\n`;
        reply += `• Est. Cost: ${r.cost}\n`;
        reply += `• Safety Impact: ${(r.safety || 'unknown').toUpperCase()}\n\n`;
      });

      // Also try LLM for additional context
      try {
        const llmResult = await callLLM(
          `The user is asking about these DTC codes: ${codes.join(', ')}. Their message: "${message}". Provide additional diagnostic insight beyond the standard code definition.`,
          context
        );
        if (llmResult.success) {
          reply += `\n💡 **Additional AI Insight:**\n${llmResult.reply}`;
        }
      } catch {
        // LLM enhancement failed, rule-based response is sufficient
      }

      return { reply, contextUsed, usedMLData, intent, provider: 'rule_engine+llm' };
    }
  }

  // 4. Try LLM with context
  try {
    const llmResult = await callLLM(message, context);
    if (llmResult.success) {
      return {
        reply: llmResult.reply,
        contextUsed,
        usedMLData,
        intent,
        provider: llmResult.provider,
      };
    }
  } catch (err) {
    logger.warn(`LLM failed, falling back to rule engine: ${err.message}`);
  }

  // 5. Fallback to rule-based response
  const ruleResponse = generateRuleBasedResponse(intent, {
    latestDiagnostic: context?.latestDiagnostic || null,
    latestAnalysis: context?.latestAnalysis || null,
    dtcCodes: context?.activeDTCs || [],
  });

  return {
    reply: ruleResponse,
    contextUsed,
    usedMLData: false,
    intent,
    provider: 'rule_engine',
  };
};

module.exports = { processChat, assembleVehicleContext };
