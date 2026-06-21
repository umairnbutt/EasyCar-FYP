/**
 * AI Routes — Extended with analysis endpoint and AI rate limiting
 */
const express = require('express');
const router = express.Router();
const { chat, getAnalysis, getChatHistory, getChatSession, deleteChatSession } = require('./ai.controller');
const { protect } = require('../../middleware/auth');
const { createRateLimiter } = require('../../middleware/rateLimiter');

const aiLimiter = createRateLimiter(15 * 60 * 1000, 30, 'AI rate limit exceeded. Please wait before sending more messages.');

router.use(protect);

router.post('/chat', aiLimiter, chat);
router.get('/analysis/:vehicleId', getAnalysis);
router.get('/history', getChatHistory);
router.get('/session/:sessionId', getChatSession);
router.delete('/session/:sessionId', deleteChatSession);

module.exports = router;
