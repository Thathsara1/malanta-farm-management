const db = require('../config/db');

// Plain CRUD on the `payments` table. Updating the parent delivery's
// paid_amount/balance (and the shop's cached balance) is handled by
// deliveryController, which wraps everything in one transaction —
// keeping that business logic in one place avoids double-updating
// the same row from two directions.
const PaymentModel = {
  async getByDelivery(deliveryId) {
    const [rows] = await db.query(
      'SELECT * FROM payments WHERE delivery_id = ? ORDER BY payment_date DESC, id DESC',
      [deliveryId]
    );
    return rows;
  },

  async getById(id) {
    const [rows] = await db.query('SELECT * FROM payments WHERE id = ?', [id]);
    return rows[0];
  },

  async create({ shop_id, delivery_id, payment_date, amount, method, reference_no, remarks, created_by }, conn = db) {
    const [result] = await conn.query(
      `INSERT INTO payments (shop_id, delivery_id, payment_date, amount, method, reference_no, remarks, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [shop_id, delivery_id, payment_date, amount, method || 'Cash', reference_no || null, remarks || null, created_by]
    );
    return result.insertId;
  },

  async remove(id, conn = db) {
    await conn.query('DELETE FROM payments WHERE id = ?', [id]);
  }
};

module.exports = PaymentModel;
