const mongoose = require('mongoose');

const shareLinkSchema = new mongoose.Schema({
  token: {
    type: String,
    required: true,
    unique: true
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  label: {
    type: String,
    default: 'Untitled Link'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  oneTimeUse: {
    type: Boolean,
    default: false
  },
  maxUses: {
    type: Number,
    default: null
  },
  useCount: {
    type: Number,
    default: 0
  },
  expiresAt: {
    type: Date,
    required: true
  },
  revokedAt: {
    type: Date,
    default: null
  },
  recipients: [{
    sessionId: String,
    joinedAt: { type: Date, default: Date.now },
    lastSeen: Date
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

shareLinkSchema.index({ token: 1 });
shareLinkSchema.index({ ownerId: 1, createdAt: -1 });

module.exports = mongoose.model('ShareLink', shareLinkSchema);
