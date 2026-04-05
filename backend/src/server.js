const app = require('./app');
const connectDB = require('./config/database');
const { PORT } = require('./config/environment');
const http = require('http');
const socketio = require('socket.io');
const jwt = require('jsonwebtoken');
const Location = require('./models/Location.model');
const ShareLink = require('./models/ShareLink.model');

// Connect to database
connectDB();

const server = http.createServer(app);
const io = socketio(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Socket.io Middleware for Authentication
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  const linkToken = socket.handshake.auth.linkToken;

  console.log('Socket handshake attempt - Token:', token ? 'PRESENT' : 'MISSING', 'LinkToken:', linkToken ? 'PRESENT' : 'MISSING');

  if (token) {
    // Owner Authentication
    jwt.verify(token, process.env.JWT_SECRET || 'secret', (err, decoded) => {
      if (err) {
        console.error('Socket JWT verification failed:', err.message);
        return next(new Error('Authentication error'));
      }
      console.log('Socket owner authenticated, userId:', decoded.id);
      socket.userId = decoded.id;
      socket.isOwner = true;
      next();
    });
  } else if (linkToken) {
    // Recipient Validation (minimal check)
    const link = await ShareLink.findOne({ token: linkToken, isActive: true });
    if (!link || link.expiresAt < new Date()) {
      console.error('Socket link validation failed for token:', linkToken);
      return next(new Error('Invalid or expired link'));
    }
    console.log('Socket recipient authenticated for link:', linkToken);
    socket.isRecipient = true;
    socket.linkToken = linkToken;
    next();
  } else {
    console.warn('Socket handshake rejected: No token or linkToken provided');
    next(new Error('Authentication error'));
  }
});

io.on('connection', (socket) => {
  console.log('User connected:', socket.userId || 'Recipient');

  if (socket.isOwner) {
    // Join owner's private room
    socket.join(`owner_${socket.userId}`);
  }

  // Recipient joins a link session
  socket.on('join:session', async (linkToken) => {
    const tokenToUse = linkToken || socket.linkToken;
    const link = await ShareLink.findOne({ token: tokenToUse, isActive: true });
    if (link) {
      socket.join(`owner_${link.ownerId}`);
      console.log(`Recipient joined session for link: ${tokenToUse}`);
    }
  });

  // Handle location updates from recipients
  socket.on('location:update', async (data) => {
    const { token, lat, lng, accuracy, altitude, speed } = data;
    
    const link = await ShareLink.findOne({ token, isActive: true });
    if (!link) return;

    // Persist to MongoDB
    const location = await Location.create({
      sessionId: token,
      ownerId: link.ownerId,
      lat,
      lng,
      accuracy,
      altitude,
      speed,
      timestamp: new Date()
    });

    // Broadcast to owner
    io.to(`owner_${link.ownerId}`).emit('location:new', {
      sessionId: token,
      lat,
      lng,
      accuracy,
      timestamp: location.timestamp
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
