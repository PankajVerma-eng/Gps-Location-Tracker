const express = require('express');
const router = express.Router();
const { getActiveSessions, getLocationHistory } = require('../controllers/location.controller');
const { protect } = require('../middleware/auth.middleware');

router.get('/sessions', protect, getActiveSessions);
router.get('/history/:sessionId', protect, getLocationHistory);

module.exports = router;
