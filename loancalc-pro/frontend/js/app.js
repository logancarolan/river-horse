/**
 * LoanCalc Pro - Frontend Application
 */

// Configuration
const API_BASE_URL = window.location.hostname === 'localhost'
    ? 'http://localhost:3001/api'
    : '/api';

// State Management
const state = {
    user: null,
    token: localStorage.getItem('auth_token'),
    currentCalculation: null
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    initTabs();
    initCalculators();
    initPricing();
    initModals();

    if (state.token) {
        loadUserProfile();
    }
});

// Auth Functions
function initAuth() {
    const loginBtn = document.getElementById('login-btn');
    const signupBtn = document.getElementById('signup-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const authForm = document.getElementById('auth-form');
    const authToggleBtn = document.getElementById('auth-toggle-btn');

    loginBtn?.addEventListener('click', () => openAuthModal('login'));
    signupBtn?.addEventListener('click', () => openAuthModal('signup'));
    logoutBtn?.addEventListener('click', logout);
    authForm?.addEventListener('submit', handleAuthSubmit);
    authToggleBtn?.addEventListener('click', toggleAuthMode);
}

async function loadUserProfile() {
    try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
            headers: {
                'Authorization': `Bearer ${state.token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            state.user = data.user;
            updateUIForAuth(true);
        } else {
            logout();
        }
    } catch (error) {
        console.error('Failed to load user profile:', error);
        logout();
    }
}

function openAuthModal(mode) {
    const modal = document.getElementById('auth-modal');
    const title = document.getElementById('auth-modal-title');
    const submitBtn = document.getElementById('auth-submit');
    const toggleText = document.getElementById('auth-toggle-text');
    const toggleBtn = document.getElementById('auth-toggle-btn');

    modal.dataset.mode = mode;

    if (mode === 'login') {
        title.textContent = 'Welcome Back';
        submitBtn.textContent = 'Login';
        toggleText.textContent = "Don't have an account?";
        toggleBtn.textContent = 'Sign up';
    } else {
        title.textContent = 'Create Account';
        submitBtn.textContent = 'Sign Up';
        toggleText.textContent = 'Already have an account?';
        toggleBtn.textContent = 'Login';
    }

    modal.classList.remove('hidden');
}

function toggleAuthMode() {
    const modal = document.getElementById('auth-modal');
    const currentMode = modal.dataset.mode;
    openAuthModal(currentMode === 'login' ? 'signup' : 'login');
}

async function handleAuthSubmit(e) {
    e.preventDefault();

    const modal = document.getElementById('auth-modal');
    const mode = modal.dataset.mode;
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const errorDiv = document.getElementById('auth-error');
    const submitBtn = document.getElementById('auth-submit');

    errorDiv.classList.add('hidden');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Loading...';

    try {
        const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            state.token = data.token;
            state.user = data.user;
            localStorage.setItem('auth_token', data.token);

            closeModal('auth-modal');
            updateUIForAuth(true);
            showToast(`Welcome${mode === 'login' ? ' back' : ''}!`, 'success');

            document.getElementById('auth-form').reset();
        } else {
            errorDiv.textContent = data.error || 'Authentication failed';
            errorDiv.classList.remove('hidden');
        }
    } catch (error) {
        errorDiv.textContent = 'Network error. Please try again.';
        errorDiv.classList.remove('hidden');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = mode === 'login' ? 'Login' : 'Sign Up';
    }
}

function logout() {
    state.token = null;
    state.user = null;
    localStorage.removeItem('auth_token');
    updateUIForAuth(false);
    showToast('Logged out successfully', 'success');
}

function updateUIForAuth(isAuthenticated) {
    const authButtons = document.getElementById('auth-buttons');
    const userMenu = document.getElementById('user-menu');
    const userEmail = document.getElementById('user-email');

    if (isAuthenticated && state.user) {
        authButtons.classList.add('hidden');
        userMenu.classList.remove('hidden');
        userEmail.textContent = state.user.email;
    } else {
        authButtons.classList.remove('hidden');
        userMenu.classList.add('hidden');
    }
}

// Tab Management
function initTabs() {
    const tabs = document.querySelectorAll('.tab');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;

            // Update active tab
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Update active content
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });

            document.getElementById(`${tabName}-tab`).classList.add('active');
        });
    });
}

// Calculator Functions
function initCalculators() {
    // Payment Calculator
    document.getElementById('payment-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();

        const principal = parseFloat(document.getElementById('payment-principal').value);
        const annualRate = parseFloat(document.getElementById('payment-rate').value);
        const termMonths = parseInt(document.getElementById('payment-term').value);

        const monthlyPayment = calculateMonthlyPayment(principal, annualRate, termMonths);

        const resultDiv = document.getElementById('payment-result');
        const valueDiv = document.getElementById('payment-value');
        const detailsDiv = document.getElementById('payment-details');

        valueDiv.textContent = `$${monthlyPayment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

        const totalPaid = monthlyPayment * termMonths;
        const totalInterest = totalPaid - principal;

        detailsDiv.innerHTML = `
            <p><strong>Total Interest:</strong> $${totalInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            <p><strong>Total Paid:</strong> $${totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            <p><strong>Loan Term:</strong> ${Math.floor(termMonths / 12)} years ${termMonths % 12} months</p>
        `;

        resultDiv.classList.remove('hidden');
    });

    // Amortization Schedule
    document.getElementById('amortization-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!checkAuth()) return;

        const principal = parseFloat(document.getElementById('amort-principal').value);
        const annualRate = parseFloat(document.getElementById('amort-rate').value);
        const termMonths = parseInt(document.getElementById('amort-term').value);
        const startDate = document.getElementById('amort-start-date').value || new Date().toISOString().split('T')[0];

        try {
            const response = await fetch(`${API_BASE_URL}/calculations/calculate/amortization`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${state.token}`
                },
                body: JSON.stringify({
                    principal,
                    annualRate,
                    termMonths,
                    startDate,
                    save: false
                })
            });

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 403) {
                    showToast(data.message || 'Upgrade to continue', 'warning');
                    setTimeout(() => {
                        document.getElementById('pricing').scrollIntoView({ behavior: 'smooth' });
                    }, 1000);
                } else {
                    throw new Error(data.error);
                }
                return;
            }

            state.currentCalculation = data.schedule;
            displayAmortizationSchedule(data.schedule);
            showToast('Schedule generated successfully', 'success');
        } catch (error) {
            showToast('Failed to generate schedule', 'error');
            console.error(error);
        }
    });

    // Save Amortization
    document.getElementById('save-amortization')?.addEventListener('click', async () => {
        if (!checkAuth()) return;

        const principal = parseFloat(document.getElementById('amort-principal').value);
        const annualRate = parseFloat(document.getElementById('amort-rate').value);
        const termMonths = parseInt(document.getElementById('amort-term').value);
        const startDate = document.getElementById('amort-start-date').value || new Date().toISOString().split('T')[0];

        try {
            const response = await fetch(`${API_BASE_URL}/calculations/calculate/amortization`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${state.token}`
                },
                body: JSON.stringify({
                    principal,
                    annualRate,
                    termMonths,
                    startDate,
                    save: true
                })
            });

            const data = await response.json();

            if (response.ok) {
                showToast('Calculation saved! Share link copied', 'success');
                const shareUrl = `${window.location.origin}/shared/${data.saved.shareToken}`;
                navigator.clipboard.writeText(shareUrl);
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            showToast('Failed to save calculation', 'error');
        }
    });

    // Compare Loans
    document.getElementById('compare-loans-btn')?.addEventListener('click', async () => {
        if (!checkAuth()) return;

        const loanItems = document.querySelectorAll('.loan-comparison-item');
        const loans = [];

        loanItems.forEach((item, index) => {
            const principal = parseFloat(item.querySelector('.compare-principal').value);
            const annualRate = parseFloat(item.querySelector('.compare-rate').value);
            const termMonths = parseInt(item.querySelector('.compare-term').value);

            if (principal && annualRate && termMonths) {
                loans.push({
                    name: `Option ${index + 1}`,
                    principal,
                    annualRate,
                    termMonths
                });
            }
        });

        if (loans.length < 2) {
            showToast('Please enter at least 2 loan options', 'warning');
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/calculations/calculate/compare`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${state.token}`
                },
                body: JSON.stringify({ loans, save: false })
            });

            const data = await response.json();

            if (response.ok) {
                displayLoanComparison(data.comparison);
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            showToast('Failed to compare loans', 'error');
        }
    });

    // Extra Payments
    document.getElementById('extra-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!checkAuth()) return;

        const principal = parseFloat(document.getElementById('extra-principal').value);
        const annualRate = parseFloat(document.getElementById('extra-rate').value);
        const termMonths = parseInt(document.getElementById('extra-term').value);
        const extraMonthlyPayment = parseFloat(document.getElementById('extra-payment').value);

        try {
            const response = await fetch(`${API_BASE_URL}/calculations/calculate/extra-payment`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${state.token}`
                },
                body: JSON.stringify({
                    principal,
                    annualRate,
                    termMonths,
                    extraMonthlyPayment,
                    save: false
                })
            });

            const data = await response.json();

            if (response.ok) {
                displayExtraPaymentImpact(data.impact);
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            showToast('Failed to calculate extra payment impact', 'error');
        }
    });

    // Add loan option
    document.getElementById('add-loan-option')?.addEventListener('click', () => {
        const container = document.getElementById('loan-comparisons');
        const currentCount = container.querySelectorAll('.loan-comparison-item').length;

        if (currentCount >= 5) {
            showToast('Maximum 5 loan options allowed', 'warning');
            return;
        }

        const newItem = document.createElement('div');
        newItem.className = 'loan-comparison-item';
        newItem.dataset.loanIndex = currentCount;
        newItem.innerHTML = `
            <h4>Option ${currentCount + 1}</h4>
            <div class="form-row">
                <div class="form-group">
                    <label>Loan Amount</label>
                    <div class="input-with-prefix">
                        <span class="input-prefix">$</span>
                        <input type="number" class="compare-principal" placeholder="250000" step="1000">
                    </div>
                </div>
                <div class="form-group">
                    <label>Interest Rate</label>
                    <div class="input-with-suffix">
                        <input type="number" class="compare-rate" placeholder="5.5" step="0.1">
                        <span class="input-suffix">%</span>
                    </div>
                </div>
                <div class="form-group">
                    <label>Term (months)</label>
                    <input type="number" class="compare-term" placeholder="360" step="1">
                </div>
            </div>
        `;

        container.appendChild(newItem);
    });
}

// Calculation Helpers
function calculateMonthlyPayment(principal, annualRate, termMonths) {
    if (annualRate === 0) {
        return principal / termMonths;
    }

    const monthlyRate = annualRate / 100 / 12;
    const payment = principal * (monthlyRate * Math.pow(1 + monthlyRate, termMonths)) /
        (Math.pow(1 + monthlyRate, termMonths) - 1);

    return Math.round(payment * 100) / 100;
}

function displayAmortizationSchedule(schedule) {
    const resultDiv = document.getElementById('amortization-result');

    // Display summary
    document.getElementById('amort-monthly').textContent =
        `$${schedule.summary.monthlyPayment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    document.getElementById('amort-payments').textContent = schedule.summary.totalPayments;
    document.getElementById('amort-interest').textContent =
        `$${schedule.summary.totalInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    document.getElementById('amort-total').textContent =
        `$${schedule.summary.totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    // Display table
    const tbody = document.getElementById('amortization-tbody');
    tbody.innerHTML = '';

    schedule.schedule.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${row.month}</td>
            <td>${row.date}</td>
            <td>$${row.payment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td>$${row.principal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td>$${row.interest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td>$${row.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        `;
        tbody.appendChild(tr);
    });

    // Create chart
    createAmortizationChart(schedule);

    resultDiv.classList.remove('hidden');
}

function createAmortizationChart(schedule) {
    const canvas = document.getElementById('amortization-chart');
    const ctx = canvas.getContext('2d');

    // Destroy existing chart if any
    if (canvas.chart) {
        canvas.chart.destroy();
    }

    // Sample data points (every 12 months for readability)
    const dataPoints = schedule.schedule.filter((row, index) => index % 12 === 0 || index === schedule.schedule.length - 1);

    canvas.chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dataPoints.map(row => row.date),
            datasets: [
                {
                    label: 'Principal',
                    data: dataPoints.map(row => row.principal),
                    borderColor: 'rgb(37, 99, 235)',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    tension: 0.4
                },
                {
                    label: 'Interest',
                    data: dataPoints.map(row => row.interest),
                    borderColor: 'rgb(239, 68, 68)',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'top'
                },
                title: {
                    display: true,
                    text: 'Principal vs Interest Over Time'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function (value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

function displayLoanComparison(comparison) {
    const resultDiv = document.getElementById('comparison-result');
    const tableDiv = document.getElementById('comparison-table');

    let html = '<table class="amortization-table"><thead><tr>';
    html += '<th>Loan Option</th>';
    html += '<th>Loan Amount</th>';
    html += '<th>Interest Rate</th>';
    html += '<th>Term</th>';
    html += '<th>Monthly Payment</th>';
    html += '<th>Total Interest</th>';
    html += '<th>Total Paid</th>';
    html += '</tr></thead><tbody>';

    comparison.forEach(loan => {
        html += `<tr>
            <td><strong>${loan.name}</strong></td>
            <td>$${loan.principal.toLocaleString()}</td>
            <td>${loan.annualRate}%</td>
            <td>${loan.termMonths} months</td>
            <td>$${loan.monthlyPayment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td>$${loan.totalInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
            <td>$${loan.totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>`;
    });

    html += '</tbody></table>';

    // Find best option
    const bestLoan = comparison.reduce((best, current) =>
        current.totalPaid < best.totalPaid ? current : best
    );

    html += `<div style="margin-top: 1.5rem; padding: 1rem; background: var(--bg-tertiary); border-radius: var(--radius);">
        <strong>Best Option:</strong> ${bestLoan.name} with total cost of $${bestLoan.totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    </div>`;

    tableDiv.innerHTML = html;
    resultDiv.classList.remove('hidden');
}

function displayExtraPaymentImpact(impact) {
    const resultDiv = document.getElementById('extra-result');

    document.getElementById('extra-standard-interest').textContent =
        `$${impact.standard.totalInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    document.getElementById('extra-standard-time').textContent =
        `${impact.standard.totalPayments} months`;

    document.getElementById('extra-accelerated-interest').textContent =
        `$${impact.accelerated.totalInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    document.getElementById('extra-accelerated-time').textContent =
        `${impact.accelerated.totalPayments} months`;

    document.getElementById('extra-interest-saved').textContent =
        `$${impact.savings.interestSaved.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    document.getElementById('extra-time-saved').textContent =
        `${impact.savings.monthsSaved} months`;

    resultDiv.classList.remove('hidden');
}

// Pricing
async function initPricing() {
    try {
        const response = await fetch(`${API_BASE_URL}/subscriptions/plans`);
        const data = await response.json();

        const pricingGrid = document.getElementById('pricing-grid');
        pricingGrid.innerHTML = '';

        data.plans.forEach((plan, index) => {
            const card = document.createElement('div');
            card.className = `pricing-card ${index === 1 ? 'featured' : ''}`;

            const featuresHtml = plan.features.map(f => `<li>${f}</li>`).join('');

            card.innerHTML = `
                <div class="pricing-plan-name">${plan.name}</div>
                <div class="pricing-price">$${plan.price}</div>
                <div class="pricing-interval">per ${plan.interval}</div>
                <ul class="pricing-features">${featuresHtml}</ul>
                <button class="btn ${index === 1 ? 'btn-primary' : 'btn-secondary'} btn-block"
                        data-plan="${plan.id}" data-price-id="${plan.stripePriceId || ''}">
                    ${plan.price === 0 ? 'Get Started' : 'Subscribe'}
                </button>
            `;

            const button = card.querySelector('button');
            button.addEventListener('click', () => handleSubscribe(plan));

            pricingGrid.appendChild(card);
        });
    } catch (error) {
        console.error('Failed to load pricing:', error);
    }
}

async function handleSubscribe(plan) {
    if (plan.price === 0) {
        openAuthModal('signup');
        return;
    }

    if (!checkAuth()) return;

    showToast('Redirecting to checkout...', 'success');

    // For demo purposes, show message about Stripe setup
    setTimeout(() => {
        showToast('Stripe integration requires setup. See README for instructions.', 'warning');
    }, 1500);

    // Uncomment when Stripe is configured:
    /*
    try {
        const response = await fetch(`${API_BASE_URL}/subscriptions/create-checkout`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify({
                priceId: plan.stripePriceId,
                plan: plan.id
            })
        });

        const data = await response.json();

        if (response.ok) {
            window.location.href = data.url;
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        showToast('Failed to start checkout', 'error');
    }
    */
}

// Modal Management
function initModals() {
    const authModal = document.getElementById('auth-modal');
    const authModalClose = authModal?.querySelector('.modal-close');
    const authModalOverlay = authModal?.querySelector('.modal-overlay');

    authModalClose?.addEventListener('click', () => closeModal('auth-modal'));
    authModalOverlay?.addEventListener('click', () => closeModal('auth-modal'));
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('hidden');
}

// Utilities
function checkAuth() {
    if (!state.token) {
        openAuthModal('login');
        showToast('Please login to use this feature', 'warning');
        return false;
    }
    return true;
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { calculateMonthlyPayment };
}
