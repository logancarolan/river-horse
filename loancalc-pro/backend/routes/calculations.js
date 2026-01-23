/**
 * Calculations Routes
 */

const express = require('express');
const router = express.Router();
const LoanCalculator = require('../utils/calculator');
const PDFGenerator = require('../utils/pdf');
const { authenticateToken, optionalAuth } = require('../middleware/auth');

module.exports = (userModel, calculationModel) => {
  // Calculate loan payment (public endpoint)
  router.post('/calculate/payment', optionalAuth, async (req, res) => {
    try {
      const { principal, annualRate, termMonths } = req.body;

      if (!principal || annualRate === undefined || !termMonths) {
        return res.status(400).json({ error: 'Missing required parameters' });
      }

      const monthlyPayment = LoanCalculator.calculateMonthlyPayment(
        parseFloat(principal),
        parseFloat(annualRate),
        parseInt(termMonths)
      );

      res.json({ monthlyPayment });
    } catch (error) {
      console.error('Payment calculation error:', error);
      res.status(500).json({ error: 'Failed to calculate payment' });
    }
  });

  // Generate amortization schedule (requires auth for saving)
  router.post('/calculate/amortization', authenticateToken, async (req, res) => {
    try {
      const { principal, annualRate, termMonths, startDate, extraPayments, save } = req.body;

      if (!principal || annualRate === undefined || !termMonths) {
        return res.status(400).json({ error: 'Missing required parameters' });
      }

      // Check usage limits
      if (req.user) {
        const canCalculate = await userModel.canPerformCalculation(req.user.userId);
        if (!canCalculate) {
          return res.status(403).json({
            error: 'Monthly calculation limit reached',
            message: 'Upgrade to Pro for unlimited calculations'
          });
        }
      }

      const schedule = LoanCalculator.generateAmortizationSchedule(
        parseFloat(principal),
        parseFloat(annualRate),
        parseInt(termMonths),
        startDate ? new Date(startDate) : new Date(),
        extraPayments || []
      );

      // Save calculation if requested and user is authenticated
      let savedCalculation = null;
      if (save && req.user) {
        await userModel.incrementUsage(req.user.userId);
        savedCalculation = await calculationModel.create(
          req.user.userId,
          'amortization',
          { principal, annualRate, termMonths, startDate, extraPayments },
          schedule,
          true // generate share token
        );
      }

      res.json({
        schedule,
        saved: savedCalculation ? {
          id: savedCalculation.id,
          shareToken: savedCalculation.share_token
        } : null
      });
    } catch (error) {
      console.error('Amortization calculation error:', error);
      res.status(500).json({ error: 'Failed to calculate amortization schedule' });
    }
  });

  // Compare multiple loans
  router.post('/calculate/compare', authenticateToken, async (req, res) => {
    try {
      const { loans, save } = req.body;

      if (!loans || !Array.isArray(loans) || loans.length === 0) {
        return res.status(400).json({ error: 'Loans array required' });
      }

      // Check usage limits
      if (req.user) {
        const canCalculate = await userModel.canPerformCalculation(req.user.userId);
        if (!canCalculate) {
          return res.status(403).json({
            error: 'Monthly calculation limit reached',
            message: 'Upgrade to Pro for unlimited calculations'
          });
        }
      }

      const comparison = LoanCalculator.compareLoans(loans);

      // Save calculation if requested
      let savedCalculation = null;
      if (save && req.user) {
        await userModel.incrementUsage(req.user.userId);
        savedCalculation = await calculationModel.create(
          req.user.userId,
          'comparison',
          { loans },
          comparison,
          true
        );
      }

      res.json({
        comparison,
        saved: savedCalculation ? {
          id: savedCalculation.id,
          shareToken: savedCalculation.share_token
        } : null
      });
    } catch (error) {
      console.error('Comparison calculation error:', error);
      res.status(500).json({ error: 'Failed to compare loans' });
    }
  });

  // Calculate extra payment impact
  router.post('/calculate/extra-payment', authenticateToken, async (req, res) => {
    try {
      const { principal, annualRate, termMonths, extraMonthlyPayment, save } = req.body;

      if (!principal || annualRate === undefined || !termMonths || !extraMonthlyPayment) {
        return res.status(400).json({ error: 'Missing required parameters' });
      }

      // Check usage limits
      if (req.user) {
        const canCalculate = await userModel.canPerformCalculation(req.user.userId);
        if (!canCalculate) {
          return res.status(403).json({
            error: 'Monthly calculation limit reached',
            message: 'Upgrade to Pro for unlimited calculations'
          });
        }
      }

      const impact = LoanCalculator.calculateExtraPaymentImpact(
        parseFloat(principal),
        parseFloat(annualRate),
        parseInt(termMonths),
        parseFloat(extraMonthlyPayment)
      );

      // Save calculation if requested
      let savedCalculation = null;
      if (save && req.user) {
        await userModel.incrementUsage(req.user.userId);
        savedCalculation = await calculationModel.create(
          req.user.userId,
          'extra_payment',
          { principal, annualRate, termMonths, extraMonthlyPayment },
          impact,
          true
        );
      }

      res.json({
        impact,
        saved: savedCalculation ? {
          id: savedCalculation.id,
          shareToken: savedCalculation.share_token
        } : null
      });
    } catch (error) {
      console.error('Extra payment calculation error:', error);
      res.status(500).json({ error: 'Failed to calculate extra payment impact' });
    }
  });

  // Calculate affordability
  router.post('/calculate/affordability', optionalAuth, async (req, res) => {
    try {
      const { monthlyPayment, annualRate, termMonths } = req.body;

      if (!monthlyPayment || annualRate === undefined || !termMonths) {
        return res.status(400).json({ error: 'Missing required parameters' });
      }

      const maxLoan = LoanCalculator.calculateAffordability(
        parseFloat(monthlyPayment),
        parseFloat(annualRate),
        parseInt(termMonths)
      );

      res.json({ maxLoanAmount: maxLoan });
    } catch (error) {
      console.error('Affordability calculation error:', error);
      res.status(500).json({ error: 'Failed to calculate affordability' });
    }
  });

  // Get saved calculations
  router.get('/saved', authenticateToken, async (req, res) => {
    try {
      const calculations = await calculationModel.findByUserId(req.user.userId);
      res.json({ calculations });
    } catch (error) {
      console.error('Get saved calculations error:', error);
      res.status(500).json({ error: 'Failed to retrieve calculations' });
    }
  });

  // Get specific calculation
  router.get('/saved/:id', authenticateToken, async (req, res) => {
    try {
      const calculation = await calculationModel.findById(req.params.id, req.user.userId);

      if (!calculation) {
        return res.status(404).json({ error: 'Calculation not found' });
      }

      res.json({ calculation });
    } catch (error) {
      console.error('Get calculation error:', error);
      res.status(500).json({ error: 'Failed to retrieve calculation' });
    }
  });

  // Get shared calculation (public)
  router.get('/shared/:shareToken', async (req, res) => {
    try {
      const calculation = await calculationModel.findByShareToken(req.params.shareToken);

      if (!calculation) {
        return res.status(404).json({ error: 'Shared calculation not found' });
      }

      res.json({ calculation });
    } catch (error) {
      console.error('Get shared calculation error:', error);
      res.status(500).json({ error: 'Failed to retrieve shared calculation' });
    }
  });

  // Delete calculation
  router.delete('/saved/:id', authenticateToken, async (req, res) => {
    try {
      const deleted = await calculationModel.delete(req.params.id, req.user.userId);

      if (!deleted) {
        return res.status(404).json({ error: 'Calculation not found' });
      }

      res.json({ message: 'Calculation deleted successfully' });
    } catch (error) {
      console.error('Delete calculation error:', error);
      res.status(500).json({ error: 'Failed to delete calculation' });
    }
  });

  // Export calculation as PDF
  router.get('/export/:id/pdf', authenticateToken, async (req, res) => {
    try {
      const user = await userModel.findById(req.user.userId);

      // PDF export only for Pro/Business users
      if (user.subscription_tier === 'free') {
        return res.status(403).json({
          error: 'PDF export requires Pro subscription',
          message: 'Upgrade to Pro to export calculations as PDF'
        });
      }

      const calculation = await calculationModel.findById(req.params.id, req.user.userId);

      if (!calculation) {
        return res.status(404).json({ error: 'Calculation not found' });
      }

      let doc;
      if (calculation.calculation_type === 'amortization') {
        doc = PDFGenerator.generateAmortizationReport(
          calculation.calculation_data,
          calculation.result_data
        );
      } else if (calculation.calculation_type === 'comparison') {
        doc = PDFGenerator.generateComparisonReport(calculation.result_data);
      } else {
        return res.status(400).json({ error: 'PDF export not supported for this calculation type' });
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=loancalc-${calculation.id}.pdf`);

      doc.pipe(res);
      doc.end();
    } catch (error) {
      console.error('PDF export error:', error);
      res.status(500).json({ error: 'Failed to export PDF' });
    }
  });

  return router;
};
