/**
 * LoanCalc Pro - Main Server
 */

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const stripe = require('stripe');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const User = require('./models/User');
const Calculation = require('./models/Calculation');

const app = express();
const PORT = process.env.PORT || 3001;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://loancalc:loancalc@localhost:5432/loancalc_pro'
});

// Initialize models
const userModel = new User(pool);
const calculationModel = new Calculation(pool);

// Initialize Stripe
const stripeClient = stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_dummy');

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Special handling for Stripe webhooks (needs raw body)
app.use('/api/subscriptions/webhook', express.raw({ type: 'application/json' }));

// JSON parsing for all other routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests, please try again later'
});

app.use('/api/', limiter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
const authRoutes = require('./routes/auth')(userModel);
const calculationRoutes = require('./routes/calculations')(userModel, calculationModel);
const subscriptionRoutes = require('./routes/subscriptions')(userModel, stripeClient);

app.use('/api/auth', authRoutes);
app.use('/api/calculations', calculationRoutes);
app.use('/api/subscriptions', subscriptionRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                    LoanCalc Pro API                       ║
║                                                           ║
║  Server running on: http://localhost:${PORT}              ║
║  Environment: ${process.env.NODE_ENV || 'development'}                              ║
║                                                           ║
║  Available endpoints:                                     ║
║  - POST /api/auth/register                                ║
║  - POST /api/auth/login                                   ║
║  - GET  /api/auth/me                                      ║
║  - POST /api/calculations/calculate/*                     ║
║  - GET  /api/calculations/saved                           ║
║  - GET  /api/subscriptions/plans                          ║
║                                                           ║
║  Health check: http://localhost:${PORT}/health            ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    pool.end(() => {
      console.log('Database pool closed');
      process.exit(0);
    });
  });
});

module.exports = app;
