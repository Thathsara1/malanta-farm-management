const db = require('../config/db');

const ShopModel = {
  async getAll() {
    const [rows] = await db.query(
      `SELECT s.*, e.full_name AS employee_name
       FROM shops s LEFT JOIN employees e ON e.id = s.employee_id
       ORDER BY s.id DESC`
    );
    return rows;
  },

  async getById(id) {
    const [rows] = await db.query(
      `SELECT s.*, e.full_name AS employee_name
       FROM shops s LEFT JOIN employees e ON e.id = s.employee_id
       WHERE s.id = ?`,
      [id]
    );
    return rows[0];
  },

  async getByEmployeeId(employeeId) {
    const [rows] = await db.query('SELECT * FROM shops WHERE employee_id = ? LIMIT 1', [employeeId]);
    return rows[0];
  },

  async assignEmployee(shopId, employeeId) {
    await db.query('UPDATE shops SET employee_id = ? WHERE id = ?', [employeeId || null, shopId]);
  },

  async create(data) {
    const { shop_code, shop_name, owner_name, address, phone, email, credit_limit, employee_id } = data;
    const [result] = await db.query(
      `INSERT INTO shops (shop_code, shop_name, owner_name, address, phone, email, credit_limit, employee_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [shop_code, shop_name, owner_name, address, phone, email, credit_limit || 0, employee_id || null]
    );
    return result.insertId;
  },

  async update(id, data) {
    const { shop_name, owner_name, address, phone, email, credit_limit, status } = data;
    await db.query(
      `UPDATE shops SET shop_name=?, owner_name=?, address=?, phone=?, email=?, credit_limit=?, status=? WHERE id=?`,
      [shop_name, owner_name, address, phone, email, credit_limit, status, id]
    );
  },

  async remove(id) {
    await db.query('DELETE FROM shops WHERE id = ?', [id]);
  },

  async search(term) {
    const like = `%${term}%`;
    const [rows] = await db.query(
      `SELECT * FROM shops WHERE shop_name LIKE ? OR owner_name LIKE ? OR phone LIKE ? OR shop_code LIKE ?`,
      [like, like, like, like]
    );
    return rows;
  },

  // Recalculate a shop's current outstanding balance from deliveries + payments
  async recalculateBalance(shopId) {
    const [rows] = await db.query(
      `SELECT COALESCE(SUM(balance),0) AS outstanding FROM deliveries WHERE shop_id = ?`,
      [shopId]
    );
    const outstanding = rows[0].outstanding;
    await db.query('UPDATE shops SET current_balance = ? WHERE id = ?', [outstanding, shopId]);
    return outstanding;
  },

  async getLedger(shopId) {
    const [deliveries] = await db.query(
      `SELECT id, invoice_number, delivery_date, grand_total, paid_amount, balance, payment_method
       FROM deliveries WHERE shop_id = ? ORDER BY delivery_date DESC`,
      [shopId]
    );
    const [payments] = await db.query(
      `SELECT id, payment_date, amount, method, reference_no FROM payments WHERE shop_id = ? ORDER BY payment_date DESC`,
      [shopId]
    );
    return { deliveries, payments };
  },

  async topCustomers(limit = 5) {
    const [rows] = await db.query(
      `SELECT s.id, s.shop_name, SUM(d.grand_total) AS total_purchases
       FROM shops s JOIN deliveries d ON d.shop_id = s.id
       GROUP BY s.id ORDER BY total_purchases DESC LIMIT ?`,
      [limit]
    );
    return rows;
  }
};

module.exports = ShopModel;
