const express = require('express');
const router = express.Router();
const { 
  generateLink, 
  validateToken, 
  getLinks, 
  revokeLink 
} = require('../controllers/shareLink.controller');
const { protect } = require('../middleware/auth.middleware');

router.post('/generate', protect, generateLink);
router.get('/', protect, getLinks);
router.get('/:token/validate', validateToken);
router.delete('/:token', protect, revokeLink);

module.exports = router;
