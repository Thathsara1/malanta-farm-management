const db = require('../config/db');

const ExpenseModel = {
  async getAll() {
    const [rows] = await db.query('SELECT * FROM expenses ORDER BY expense_date DESC, id DESC');
    return rows;
  },

  async getById(id) {
    const [rows] = await db.query('SELECT * FROM expenses WHERE id = ?', [id]);
    return rows[0];
  },

  async create(data) {
    const { expense_date, category, description, amount, paid_to, receipt_file, created_by } = data;
    const [result] = await db.query(
      `INSERT INTO expenses (expense_date, category, description, amount, paid_to, receipt_file, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [expense_date, category, description, amount, paid_to, receipt_file || null, created_by]
    );
    return result.insertId;
  },

  async update(id, data) {
    const { expense_date, category, description, amount, paid_to, receipt_file } = data;
    await db.query(
      `UPDATE expenses SET expense_date=?, category=?, description=?, amount=?, paid_to=?, receipt_file = COALESCE(?, receipt_file) WHERE id=?`,
      [expense_date, category, description, amount, paid_to, receipt_file || null, id]
    );
  },

  async remove(id) {
    await db.query('DELETE FROM expenses WHERE id = ?', [id]);
  },

  async getTotalBetween(dateFrom, dateTo) {
    const [rows] = await db.query(
      `SELECT COALESCE(SUM(amount),0) AS total FROM expenses WHERE expense_date BETWEEN ? AND ?`,
      [dateFrom, dateTo]
    );
    return rows[0].total;
  },

  async getTotalByCategoryBetween(category, dateFrom, dateTo) {
    const [rows] = await db.query(
      `SELECT COALESCE(SUM(amount),0) AS total FROM expenses WHERE category = ? AND expense_date BETWEEN ? AND ?`,
      [category, dateFrom, dateTo]
    );
    return rows[0].total;
  },

  async getByCategoryBetween(dateFrom, dateTo) {
    const [rows] = await db.query(
      `SELECT category, SUM(amount) AS total FROM expenses
       WHERE expense_date BETWEEN ? AND ? GROUP BY category ORDER BY total DESC`,
      [dateFrom, dateTo]
    );
    return rows;
  },

  async getTotalByCategoryBetween(category, dateFrom, dateTo) {
    const [rows] = await db.query(
      `SELECT COALESCE(SUM(amount),0) AS total FROM expenses WHERE category = ? AND expense_date BETWEEN ? AND ?`,
      [category, dateFrom, dateTo]
    );
    return rows[0].total;
  }
};

module.exports = ExpenseModel;
