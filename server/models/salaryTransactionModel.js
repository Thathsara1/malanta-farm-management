const db = require('../config/db');

const SalaryTransactionModel = {
  // List transactions, optionally filtered by employee and/or month (YYYY-MM)
  async getAll({ employee_id, month_year } = {}) {
    let sql = `SELECT st.*, e.full_name FROM salary_transactions st
               JOIN employees e ON e.id = st.employee_id WHERE 1=1`;
    const params = [];

    if (employee_id) { sql += ' AND st.employee_id = ?'; params.push(employee_id); }
    if (month_year) { sql += ' AND DATE_FORMAT(st.transaction_date, "%Y-%m") = ?'; params.push(month_year); }

    sql += ' ORDER BY st.transaction_date DESC, st.id DESC';
    const [rows] = await db.query(sql, params);
    return rows;
  },

  async create({ employee_id, transaction_date, type, amount, remarks, created_by }) {
    const [result] = await db.query(
      `INSERT INTO salary_transactions (employee_id, transaction_date, type, amount, remarks, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [employee_id, transaction_date, type, Number(amount) || 0, remarks, created_by]
    );
    return result.insertId;
  },

  async remove(id) {
    await db.query('DELETE FROM salary_transactions WHERE id = ?', [id]);
  },

  // Sum of advances and leave deductions for one employee in a given month (YYYY-MM),
  // used to auto-prefill the salary processing form.
  async getMonthSummary(employee_id, month_year) {
    const [rows] = await db.query(
      `SELECT type, COALESCE(SUM(amount),0) AS total
       FROM salary_transactions
       WHERE employee_id = ? AND DATE_FORMAT(transaction_date, "%Y-%m") = ?
       GROUP BY type`,
      [employee_id, month_year]
    );
    const summary = { advance: 0, leave: 0 };
    rows.forEach(r => { summary[r.type] = Number(r.total); });
    return summary;
  }
};

module.exports = SalaryTransactionModel;
