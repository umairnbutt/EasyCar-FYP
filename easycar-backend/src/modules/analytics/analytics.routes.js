/**
 * Analytics Routes
 */
const express = require('express');
const router = express.Router();
const { getDTCFrequency, getRiskDistribution, getAvgHealth, getFailureFrequency, getMaintenanceTrends, getWorkshopDemand } = require('./analytics.controller');
const { protect } = require('../../middleware/auth');

router.use(protect);

router.get('/dtc-frequency', getDTCFrequency);
router.get('/risk-distribution', getRiskDistribution);
router.get('/avg-health', getAvgHealth);
router.get('/failure-frequency', getFailureFrequency);
router.get('/maintenance-trends', getMaintenanceTrends);
router.get('/workshop-demand', getWorkshopDemand);

module.exports = router;
