const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lat: {
    type: Number,
    required: true
  },
  lng: {
    type: Number,
    required: true
  },
  accuracy: {
    type: Number
  },
  altitude: {
    type: Number,
    default: null
  },
  speed: {
    type: Number,
    default: null
  },
  heading: {
    type: Number,
    default: null
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// TTL index: auto-delete records older than 30 days (2592000 seconds)
locationSchema.index({ timestamp: 1 }, { expireAfterSeconds: 2592000 });
locationSchema.index({ sessionId: 1, timestamp: -1 });
locationSchema.index({ ownerId: 1, timestamp: -1 });

module.exports = mongoose.model('Location', locationSchema);
