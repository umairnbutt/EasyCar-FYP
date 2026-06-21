const express = require('express');
const { protect } = require('../../middleware/auth');
const favoriteController = require('./favorite.controller');

const router = express.Router();

router.use(protect); // All favorite routes require auth

router.get('/', favoriteController.getFavorites);
router.post('/quick-rebook', favoriteController.quickRebook);

module.exports = router;
