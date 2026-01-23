/**
 * Calculation Model
 */

const { v4: uuidv4 } = require('uuid');

class Calculation {
  constructor(pool) {
    this.pool = pool;
  }

  async create(userId, calculationType, calculationData, resultData, generateShareToken = false) {
    const shareToken = generateShareToken ? uuidv4() : null;

    const result = await this.pool.query(
      `INSERT INTO calculations (user_id, calculation_type, calculation_data, result_data, share_token)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, calculationType, JSON.stringify(calculationData), JSON.stringify(resultData), shareToken]
    );

    return result.rows[0];
  }

  async findById(id, userId = null) {
    const query = userId
      ? 'SELECT * FROM calculations WHERE id = $1 AND user_id = $2'
      : 'SELECT * FROM calculations WHERE id = $1';

    const params = userId ? [id, userId] : [id];
    const result = await this.pool.query(query, params);

    return result.rows[0];
  }

  async findByShareToken(shareToken) {
    const result = await this.pool.query(
      'SELECT * FROM calculations WHERE share_token = $1',
      [shareToken]
    );
    return result.rows[0];
  }

  async findByUserId(userId, limit = 50) {
    const result = await this.pool.query(
      `SELECT * FROM calculations
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    return result.rows;
  }

  async delete(id, userId) {
    const result = await this.pool.query(
      'DELETE FROM calculations WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );
    return result.rows[0];
  }

  async generateShareToken(id, userId) {
    const shareToken = uuidv4();
    const result = await this.pool.query(
      `UPDATE calculations
       SET share_token = $1
       WHERE id = $2 AND user_id = $3
       RETURNING *`,
      [shareToken, id, userId]
    );
    return result.rows[0];
  }
}

module.exports = Calculation;
