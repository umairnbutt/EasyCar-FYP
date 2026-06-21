/**
 * Diagnostic Routes — Extended with real-time ingestion
 */
const express = require('express');
const router = express.Router();
const { submitDiagnostic, createScan, getDiagnostics, getLatestDiagnostic, getVehicleHistory, getVehicleDiagnosticSummary, getDiagnosticById, deleteDiagnostic } = require('./diagnostic.controller');
const { protect } = require('../../middleware/auth');

router.use(protect);

router.post('/', submitDiagnostic);
router.post('/scan', createScan);
router.get('/', getDiagnostics);
router.get('/latest', getLatestDiagnostic);
router.get('/vehicle/:vehicleId/history', getVehicleHistory);
router.get('/vehicle/:vehicleId/summary', getVehicleDiagnosticSummary);
router.get('/:id', getDiagnosticById);
router.delete('/:id', deleteDiagnostic);

module.exports = router;
