/**
 * LoanCalc Pro - Loan Calculation Engine
 * Handles all financial calculations for loans and amortization schedules
 */

class LoanCalculator {
  /**
   * Calculate monthly payment for a loan
   * @param {number} principal - Loan amount
   * @param {number} annualRate - Annual interest rate (as percentage, e.g., 5.5 for 5.5%)
   * @param {number} termMonths - Loan term in months
   * @returns {number} Monthly payment amount
   */
  static calculateMonthlyPayment(principal, annualRate, termMonths) {
    if (annualRate === 0) {
      return principal / termMonths;
    }

    const monthlyRate = annualRate / 100 / 12;
    const payment = principal * (monthlyRate * Math.pow(1 + monthlyRate, termMonths)) /
                    (Math.pow(1 + monthlyRate, termMonths) - 1);

    return Math.round(payment * 100) / 100;
  }

  /**
   * Generate complete amortization schedule
   * @param {number} principal - Loan amount
   * @param {number} annualRate - Annual interest rate (as percentage)
   * @param {number} termMonths - Loan term in months
   * @param {Date} startDate - Loan start date
   * @param {Array} extraPayments - Array of {month: number, amount: number}
   * @returns {Object} Complete amortization schedule with summary
   */
  static generateAmortizationSchedule(principal, annualRate, termMonths, startDate = new Date(), extraPayments = []) {
    const monthlyPayment = this.calculateMonthlyPayment(principal, annualRate, termMonths);
    const monthlyRate = annualRate / 100 / 12;

    let balance = principal;
    const schedule = [];
    let totalInterest = 0;
    let totalPrincipal = 0;
    let totalExtraPayments = 0;
    let month = 0;

    const extraPaymentsMap = {};
    extraPayments.forEach(ep => {
      extraPaymentsMap[ep.month] = ep.amount;
    });

    while (balance > 0.01 && month < 600) { // Max 50 years to prevent infinite loops
      month++;

      const interestPayment = balance * monthlyRate;
      let principalPayment = monthlyPayment - interestPayment;

      // Handle extra payments
      const extraPayment = extraPaymentsMap[month] || 0;
      totalExtraPayments += extraPayment;

      // Ensure we don't overpay
      if (principalPayment + extraPayment > balance) {
        principalPayment = balance;
      } else {
        principalPayment += extraPayment;
      }

      balance -= principalPayment;
      totalInterest += interestPayment;
      totalPrincipal += principalPayment - extraPayment;

      const paymentDate = new Date(startDate);
      paymentDate.setMonth(paymentDate.getMonth() + month);

      schedule.push({
        month,
        date: paymentDate.toISOString().split('T')[0],
        payment: Math.round((interestPayment + principalPayment) * 100) / 100,
        principal: Math.round((principalPayment - extraPayment) * 100) / 100,
        interest: Math.round(interestPayment * 100) / 100,
        extraPayment: Math.round(extraPayment * 100) / 100,
        balance: Math.round(balance * 100) / 100
      });
    }

    return {
      schedule,
      summary: {
        monthlyPayment: Math.round(monthlyPayment * 100) / 100,
        totalPayments: month,
        totalInterest: Math.round(totalInterest * 100) / 100,
        totalPrincipal: Math.round(totalPrincipal * 100) / 100,
        totalExtraPayments: Math.round(totalExtraPayments * 100) / 100,
        totalPaid: Math.round((totalInterest + totalPrincipal + totalExtraPayments) * 100) / 100,
        payoffDate: schedule[schedule.length - 1]?.date
      }
    };
  }

  /**
   * Compare multiple loan scenarios
   * @param {Array} loans - Array of loan objects {principal, annualRate, termMonths, name}
   * @returns {Array} Comparison results
   */
  static compareLoans(loans) {
    return loans.map(loan => {
      const monthlyPayment = this.calculateMonthlyPayment(loan.principal, loan.annualRate, loan.termMonths);
      const schedule = this.generateAmortizationSchedule(loan.principal, loan.annualRate, loan.termMonths);

      return {
        name: loan.name,
        principal: loan.principal,
        annualRate: loan.annualRate,
        termMonths: loan.termMonths,
        monthlyPayment,
        totalInterest: schedule.summary.totalInterest,
        totalPaid: schedule.summary.totalPaid
      };
    });
  }

  /**
   * Calculate the impact of extra payments
   * @param {number} principal - Loan amount
   * @param {number} annualRate - Annual interest rate
   * @param {number} termMonths - Loan term in months
   * @param {number} extraMonthlyPayment - Extra amount paid each month
   * @returns {Object} Comparison with and without extra payments
   */
  static calculateExtraPaymentImpact(principal, annualRate, termMonths, extraMonthlyPayment) {
    const standardSchedule = this.generateAmortizationSchedule(principal, annualRate, termMonths);

    const extraPayments = [];
    for (let i = 1; i <= termMonths; i++) {
      extraPayments.push({ month: i, amount: extraMonthlyPayment });
    }

    const acceleratedSchedule = this.generateAmortizationSchedule(principal, annualRate, termMonths, new Date(), extraPayments);

    return {
      standard: standardSchedule.summary,
      accelerated: acceleratedSchedule.summary,
      savings: {
        interestSaved: Math.round((standardSchedule.summary.totalInterest - acceleratedSchedule.summary.totalInterest) * 100) / 100,
        monthsSaved: standardSchedule.summary.totalPayments - acceleratedSchedule.summary.totalPayments,
        totalSaved: Math.round((standardSchedule.summary.totalPaid - acceleratedSchedule.summary.totalPaid +
                     (acceleratedSchedule.summary.totalPayments * extraMonthlyPayment)) * 100) / 100
      }
    };
  }

  /**
   * Calculate affordability - how much can be borrowed
   * @param {number} monthlyPayment - Maximum affordable monthly payment
   * @param {number} annualRate - Annual interest rate
   * @param {number} termMonths - Loan term in months
   * @returns {number} Maximum loan amount
   */
  static calculateAffordability(monthlyPayment, annualRate, termMonths) {
    if (annualRate === 0) {
      return monthlyPayment * termMonths;
    }

    const monthlyRate = annualRate / 100 / 12;
    const principal = monthlyPayment * (Math.pow(1 + monthlyRate, termMonths) - 1) /
                      (monthlyRate * Math.pow(1 + monthlyRate, termMonths));

    return Math.round(principal * 100) / 100;
  }

  /**
   * Calculate APR (Annual Percentage Rate) including fees
   * @param {number} principal - Loan amount
   * @param {number} monthlyPayment - Monthly payment
   * @param {number} termMonths - Loan term in months
   * @param {number} fees - Upfront fees
   * @returns {number} APR as percentage
   */
  static calculateAPR(principal, monthlyPayment, termMonths, fees = 0) {
    // Net amount received after fees
    const netPrincipal = principal - fees;

    // Use Newton-Raphson method to solve for interest rate
    let rate = 0.05; // Initial guess: 5%
    const tolerance = 0.00001;
    const maxIterations = 100;

    for (let i = 0; i < maxIterations; i++) {
      const monthlyRate = rate / 12;
      const pv = monthlyPayment * (1 - Math.pow(1 + monthlyRate, -termMonths)) / monthlyRate;
      const pvDerivative = monthlyPayment * (
        (termMonths * Math.pow(1 + monthlyRate, -(termMonths + 1))) / monthlyRate -
        (1 - Math.pow(1 + monthlyRate, -termMonths)) / (monthlyRate * monthlyRate)
      ) / 12;

      const diff = pv - netPrincipal;

      if (Math.abs(diff) < tolerance) {
        return Math.round(rate * 100 * 100) / 100;
      }

      rate = rate - diff / pvDerivative;

      // Keep rate positive
      if (rate < 0) rate = 0.001;
    }

    return Math.round(rate * 100 * 100) / 100;
  }
}

module.exports = LoanCalculator;
