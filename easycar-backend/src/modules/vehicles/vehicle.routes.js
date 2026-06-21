/**
 * Vehicle Routes
 */
const express = require('express');
const router = express.Router();
const { getMyVehicles, getVehicles, getVehicleById, createVehicle, updateVehicle, deleteVehicle } = require('./vehicle.controller');
const { protect } = require('../../middleware/auth');

router.use(protect);

router.get('/my', getMyVehicles);
router.get('/', getVehicles);
router.get('/:id', getVehicleById);
router.post('/', createVehicle);
router.put('/:id', updateVehicle);
router.delete('/:id', deleteVehicle);

module.exports = router;
