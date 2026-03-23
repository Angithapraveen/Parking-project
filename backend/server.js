/**
 * Valet Parking Management System - Backend Server
 * Main entry point for the Express.js application
 */

require('dotenv').config();
console.log('--- SERVER STARTING ---');
const express = require('express');
const cors = require('cors');
const { pool } = require('./config/database');

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Log all requests
app.use((req, res, next) => {
  console.log(`[REQUEST] ${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/locations', require('./routes/locations'));
app.use('/api/drivers', require('./routes/drivers'));
app.use('/api/slots', require('./routes/slots'));
app.use('/api/vehicles', require('./routes/vehicles'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/whatsapp', require('./routes/whatsapp'));
app.use('/api/whatsapp-logs', require('./routes/whatsappLogs'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/parking', require('./routes/parking'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/owner', require('./routes/owner'));

console.log('Registered Routes:');
console.log('- GET /api/auth/login');
console.log('- GET /api/whatsapp/config');
console.log('- GET /api/whatsapp/logs');
console.log('- ANY OTHER /api/whatsapp/*');

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Valet Parking API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

const PORT = process.env.PORT || 3000;

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  
  // Test database connection
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Database connected successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
  }
});

module.exports = app;
