const ShareLink = require('../models/ShareLink.model');
const { v4: uuidv4 } = require('uuid');

// @desc    Generate a new share link
// @route   POST /api/links/generate
// @access  Private
exports.generateLink = async (req, res) => {
  try {
    const { label, expiryHours, oneTimeUse, maxUses } = req.body;

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + (expiryHours || 24));

    const token = uuidv4();

    const shareLink = await ShareLink.create({
      token,
      ownerId: req.user.id,
      label: label || 'Untitled Link',
      oneTimeUse: !!oneTimeUse,
      maxUses: maxUses || null,
      expiresAt
    });

    res.status(201).json({
      success: true,
      data: {
        token: shareLink.token,
        label: shareLink.label,
        expiresAt: shareLink.expiresAt
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Validate a share link token
// @route   GET /api/links/:token/validate
// @access  Public
exports.validateToken = async (req, res) => {
  try {
    const { token } = req.params;

    const shareLink = await ShareLink.findOne({ token, isActive: true, revokedAt: null });

    if (!shareLink) {
      return res.status(404).json({ success: false, message: 'Invalid or expired link' });
    }

    if (shareLink.expiresAt < new Date()) {
      shareLink.isActive = false;
      await shareLink.save();
      return res.status(404).json({ success: false, message: 'Link has expired' });
    }

    if (shareLink.maxUses && shareLink.useCount >= shareLink.maxUses) {
      shareLink.isActive = false;
      await shareLink.save();
      return res.status(404).json({ success: false, message: 'Link has reached max uses' });
    }

    res.status(200).json({
      success: true,
      valid: true,
      label: shareLink.label,
      ownerId: shareLink.ownerId
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all links for current user
// @route   GET /api/links
// @access  Private
exports.getLinks = async (req, res) => {
  try {
    console.log('Fetching links for user:', req.user ? req.user.id : 'UNDEFINED');
    
    if (!req.user || !req.user.id) {
      console.error('Authentication error: req.user is missing in getLinks');
      return res.status(401).json({ success: false, message: 'Not authorized, user missing' });
    }

    const links = await ShareLink.find({ ownerId: req.user.id }).sort({ createdAt: -1 });
    console.log(`Found ${links.length} links for user ${req.user.id}`);

    res.status(200).json({
      success: true,
      count: links.length,
      data: links
    });
  } catch (err) {
    console.error('Error in getLinks controller:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Revoke a link
// @route   DELETE /api/links/:token
// @access  Private
exports.revokeLink = async (req, res) => {
  try {
    const { token } = req.params;

    const shareLink = await ShareLink.findOne({ token, ownerId: req.user.id });

    if (!shareLink) {
      return res.status(404).json({ success: false, message: 'Link not found' });
    }

    shareLink.isActive = false;
    shareLink.revokedAt = new Date();
    await shareLink.save();

    res.status(200).json({ success: true, message: 'Link revoked' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
