const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const authRoutes = require('./routes/auth.routes');
const shareLinkRoutes = require('./routes/shareLink.routes');
const locationRoutes = require('./routes/location.routes');

const app = express();

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Dev logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Enable CORS
app.use(cors());

// Set security headers
app.use(helmet());

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/links', shareLinkRoutes);
app.use('/api/location', locationRoutes);

// Basic health check
app.get('/', (req, res) => {
  res.send('GPS Tracker API is running...');
});

module.exports = app;
