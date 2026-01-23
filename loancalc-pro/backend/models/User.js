/**
 * User Model
 */

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

class User {
  constructor(pool) {
    this.pool = pool;
  }

  async create(email, password) {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await this.pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, subscription_tier, created_at`,
      [email, passwordHash]
    );
    return result.rows[0];
  }

  async findByEmail(email) {
    const result = await this.pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  }

  async findById(id) {
    const result = await this.pool.query(
      'SELECT id, email, subscription_tier, stripe_customer_id, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  async verifyPassword(email, password) {
    const user = await this.findByEmail(email);
    if (!user) return null;

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) return null;

    // Don't return password hash
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async updateSubscription(userId, tier, stripeCustomerId, stripeSubscriptionId) {
    const result = await this.pool.query(
      `UPDATE users
       SET subscription_tier = $1,
           stripe_customer_id = $2,
           stripe_subscription_id = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING id, email, subscription_tier`,
      [tier, stripeCustomerId, stripeSubscriptionId, userId]
    );
    return result.rows[0];
  }

  async getUsageThisMonth(userId) {
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
    const result = await this.pool.query(
      `SELECT calculation_count FROM usage_tracking
       WHERE user_id = $1 AND month = $2`,
      [userId, currentMonth]
    );

    return result.rows[0]?.calculation_count || 0;
  }

  async incrementUsage(userId) {
    const currentMonth = new Date().toISOString().slice(0, 7);
    await this.pool.query(
      `INSERT INTO usage_tracking (user_id, month, calculation_count)
       VALUES ($1, $2, 1)
       ON CONFLICT (user_id, month)
       DO UPDATE SET calculation_count = usage_tracking.calculation_count + 1`,
      [userId, currentMonth]
    );
  }

  async canPerformCalculation(userId) {
    const user = await this.findById(userId);
    if (!user) return false;

    // Paid users have unlimited calculations
    if (user.subscription_tier !== 'free') {
      return true;
    }

    // Free users limited to 5 per month
    const usage = await this.getUsageThisMonth(userId);
    return usage < 5;
  }
}

module.exports = User;
