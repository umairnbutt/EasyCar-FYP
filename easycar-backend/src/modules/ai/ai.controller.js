/**
 * AI Controller — Context-Aware Chat with Hybrid Intelligence
 * No static responses. Uses rule engine + LLM + ML data.
 */
const AIChat = require('./ai.model');
const AIAnalysis = require('./ai-analysis.model');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');
const { processChat, assembleVehicleContext } = require('./ai.service');

/**
 * @route   POST /api/ai/chat
 * @desc    Send a message and get context-aware AI response
 * @access  Private
 */
const chat = asyncHandler(async (req, res) => {
  const { message, sessionId } = req.body;

  if (!message || message.trim().length === 0) {
    return sendError(res, 'Message is required', 400);
  }

  if (message.trim().length > 2000) {
    return sendError(res, 'Message too long. Maximum 2000 characters.', 400);
  }

  // Find or create chat session
  let chatSession;
  if (sessionId) {
    chatSession = await AIChat.findOne({ sessionId, userId: req.user.id });
  }

  if (!chatSession) {
    // Assemble initial vehicle context for session
    const context = await assembleVehicleContext(req.user.id);
    chatSession = new AIChat({
      userId: req.user.id,
      messages: [],
      vehicleContext: context ? {
        vehicleId: context.vehicleId,
        rpm: context.rpm,
        engineTemp: context.engineTemp,
        fuelLevel: context.fuelLevel,
        speed: context.speed,
        riskLevel: context.riskLevel,
        predictedFailure: context.predictedFailure,
        healthScore: context.healthScore,
        activeDTCs: context.activeDTCs,
      } : undefined,
    });
  }

  // Add user message
  chatSession.messages.push({
    role: 'user',
    content: message.trim(),
  });

  // Process through hybrid AI pipeline
  const result = await processChat(req.user.id, message.trim());

  // Add AI response
  chatSession.messages.push({
    role: 'assistant',
    content: result.reply,
    contextUsed: result.contextUsed,
    usedMLData: result.usedMLData,
    intent: result.intent,
  });

  await chatSession.save();

  sendSuccess(res, {
    sessionId: chatSession.sessionId,
    reply: result.reply,
    context_used: result.contextUsed,
    used_ml_data: result.usedMLData,
    intent: result.intent,
    provider: result.provider,
    messageCount: chatSession.messages.length,
  });
});

/**
 * @route   GET /api/ai/analysis/:vehicleId
 * @desc    Get latest ML analysis for a vehicle
 * @access  Private
 */
const getAnalysis = asyncHandler(async (req, res) => {
  const analysis = await AIAnalysis.findOne({ vehicleId: req.params.vehicleId, userId: req.user.id })
    .sort({ createdAt: -1 });

  if (!analysis) {
    return sendSuccess(res, {
      message: 'No AI analysis available. Connect your OBD-II device and run diagnostics to get predictions.',
      analysis: null,
    });
  }

  sendSuccess(res, { analysis });
});

/**
 * @route   GET /api/ai/history
 * @desc    Get chat history
 * @access  Private
 */
const getChatHistory = asyncHandler(async (req, res) => {
  const chats = await AIChat.find({ userId: req.user.id, isActive: true })
    .sort({ updatedAt: -1 })
    .limit(10);
  sendSuccess(res, { chats });
});

/**
 * @route   GET /api/ai/session/:sessionId
 * @desc    Get specific chat session
 * @access  Private
 */
const getChatSession = asyncHandler(async (req, res) => {
  const chat = await AIChat.findOne({ sessionId: req.params.sessionId, userId: req.user.id });
  if (!chat) return sendError(res, 'Chat session not found', 404);
  sendSuccess(res, { chat });
});

/**
 * @route   DELETE /api/ai/session/:sessionId
 * @desc    Delete chat session
 * @access  Private
 */
const deleteChatSession = asyncHandler(async (req, res) => {
  const chat = await AIChat.findOneAndUpdate(
    { sessionId: req.params.sessionId, userId: req.user.id },
    { isActive: false },
    { new: true }
  );
  if (!chat) return sendError(res, 'Chat session not found', 404);
  sendSuccess(res, null, 'Chat session deleted');
});

module.exports = { chat, getAnalysis, getChatHistory, getChatSession, deleteChatSession };
