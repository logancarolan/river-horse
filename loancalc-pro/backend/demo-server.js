/**
 * LoanCalc Pro - Demo Server (No Database Required)
 * Quick demo version for testing the frontend
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const LoanCalculator = require('./utils/calculator');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Demo auth endpoints (no real auth, just for frontend to work)
app.post('/api/auth/register', (req, res) => {
  res.json({
    message: 'Demo mode - registration simulated',
    user: {
      id: 1,
      email: req.body.email,
      subscription_tier: 'pro'
    },
    token: 'demo-token-12345'
  });
});

app.post('/api/auth/login', (req, res) => {
  res.json({
    message: 'Demo mode - login simulated',
    user: {
      id: 1,
      email: req.body.email,
      subscription_tier: 'pro'
    },
    token: 'demo-token-12345'
  });
});

app.get('/api/auth/me', (req, res) => {
  res.json({
    user: {
      id: 1,
      email: 'demo@loancalcpro.com',
      subscription_tier: 'pro',
      usage_this_month: 0,
      usage_limit: null
    }
  });
});

// Calculate payment
app.post('/api/calculations/calculate/payment', (req, res) => {
  try {
    const { principal, annualRate, termMonths } = req.body;
    const monthlyPayment = LoanCalculator.calculateMonthlyPayment(
      parseFloat(principal),
      parseFloat(annualRate),
      parseInt(termMonths)
    );
    res.json({ monthlyPayment });
  } catch (error) {
    res.status(500).json({ error: 'Calculation failed' });
  }
});

// Generate amortization schedule
app.post('/api/calculations/calculate/amortization', (req, res) => {
  try {
    const { principal, annualRate, termMonths, startDate } = req.body;
    const schedule = LoanCalculator.generateAmortizationSchedule(
      parseFloat(principal),
      parseFloat(annualRate),
      parseInt(termMonths),
      startDate ? new Date(startDate) : new Date()
    );
    res.json({
      schedule,
      saved: { id: 1, shareToken: 'demo-share-token' }
    });
  } catch (error) {
    res.status(500).json({ error: 'Calculation failed' });
  }
});

// Compare loans
app.post('/api/calculations/calculate/compare', (req, res) => {
  try {
    const { loans } = req.body;
    const comparison = LoanCalculator.compareLoans(loans);
    res.json({ comparison });
  } catch (error) {
    res.status(500).json({ error: 'Comparison failed' });
  }
});

// Extra payment impact
app.post('/api/calculations/calculate/extra-payment', (req, res) => {
  try {
    const { principal, annualRate, termMonths, extraMonthlyPayment } = req.body;
    const impact = LoanCalculator.calculateExtraPaymentImpact(
      parseFloat(principal),
      parseFloat(annualRate),
      parseInt(termMonths),
      parseFloat(extraMonthlyPayment)
    );
    res.json({ impact });
  } catch (error) {
    res.status(500).json({ error: 'Calculation failed' });
  }
});

// Get subscription plans
app.get('/api/subscriptions/plans', (req, res) => {
  res.json({
    plans: [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        interval: 'month',
        features: [
          '5 calculations per month',
          'Basic loan calculator',
          'Amortization schedules',
          'Save calculations (limited)'
        ]
      },
      {
        id: 'pro',
        name: 'Pro',
        price: 15,
        interval: 'month',
        stripePriceId: 'demo_price_pro',
        features: [
          'Unlimited calculations',
          'All calculator types',
          'PDF exports',
          'Save unlimited calculations',
          'Share calculations',
          'Priority support'
        ]
      },
      {
        id: 'business',
        name: 'Business',
        price: 35,
        interval: 'month',
        stripePriceId: 'demo_price_business',
        features: [
          'Everything in Pro',
          'White-label option',
          'Custom branding',
          'API access',
          'Team collaboration',
          'Dedicated support'
        ]
      }
    ]
  });
});

// Serve frontend for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║            LoanCalc Pro - DEMO MODE                       ║
║                                                           ║
║  🌐 Application: http://localhost:${PORT}                 ║
║  💚 Status: Running                                       ║
║                                                           ║
║  ⚠️  DEMO MODE: No database required                      ║
║     All features work, data not persisted                ║
║                                                           ║
║  Open http://localhost:${PORT} in your browser            ║
╚═══════════════════════════════════════════════════════════╝
  `);
});
