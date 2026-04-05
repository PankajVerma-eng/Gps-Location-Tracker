const Location = require('../models/Location.model');
const ShareLink = require('../models/ShareLink.model');

// @desc    Get active sessions for owner
// @route   GET /api/location/sessions
// @access  Private
exports.getActiveSessions = async (req, res) => {
  try {
    // Find all active links for the owner
    const links = await ShareLink.find({ ownerId: req.user.id, isActive: true });
    const linkTokens = links.map(l => l.token);

    // Get the latest location for each active session
    const sessions = await Location.aggregate([
      { $match: { sessionId: { $in: linkTokens } } },
      { $sort: { timestamp: -1 } },
      { 
        $group: { 
          _id: '$sessionId', 
          latestLocation: { $first: '$$ROOT' } 
        } 
      }
    ]);

    res.status(200).json({
      success: true,
      data: sessions.map(s => s.latestLocation)
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get location history for a session
// @route   GET /api/location/history/:sessionId
// @access  Private
exports.getLocationHistory = async (req, res) => {
  try {
    const { sessionId } = req.params;

    // Verify owner
    const link = await ShareLink.findOne({ token: sessionId, ownerId: req.user.id });
    if (!link) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const locations = await Location.find({ sessionId }).sort({ timestamp: 1 });

    res.status(200).json({
      success: true,
      data: locations
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
