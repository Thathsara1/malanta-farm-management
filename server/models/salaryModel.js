const db = require('../config/db');

const SalaryModel = {
  async getAll() {
    const [rows] = await db.query(
      `SELECT sh.*, e.full_name, e.job_position FROM salary_history sh
       JOIN employees e ON e.id = sh.employee_id
       ORDER BY sh.month_year DESC, sh.id DESC`
    );
    return rows;
  },

  async getByEmployee(employeeId) {
    const [rows] = await db.query(
      'SELECT * FROM salary_history WHERE employee_id = ? ORDER BY month_year DESC',
      [employeeId]
    );
    return rows;
  },

  async getById(id) {
    const [rows] = await db.query(
      `SELECT sh.*, e.full_name, e.job_position, e.nic FROM salary_history sh
       JOIN employees e ON e.id = sh.employee_id WHERE sh.id = ?`,
      [id]
    );
    return rows[0];
  },

  async create(data) {
    const { employee_id, month_year, remarks, other_deduction_details } = data;

    // Coerce every numeric field to a real number, defaulting blank/undefined to 0.
    // (Using `Number(x) || 0` here, not just default params, because an empty
    // string from a blank form field is not `undefined` and would otherwise
    // pass straight through to MySQL and fail the decimal column type.)
    const basic_salary = Number(data.basic_salary) || 0;
    const advance_salary = Number(data.advance_salary) || 0;
    const leave_deduction = Number(data.leave_deduction) || 0;
    const late_deduction = Number(data.late_deduction) || 0;
    const bonus = Number(data.bonus) || 0;
    const other_deduction = Number(data.other_deduction) || 0;

    const net_salary = basic_salary + bonus - advance_salary - leave_deduction - late_deduction - other_deduction;

    const [result] = await db.query(
      `INSERT INTO salary_history
        (employee_id, month_year, basic_salary, advance_salary, leave_deduction, late_deduction, bonus, other_deduction, other_deduction_details, net_salary, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [employee_id, month_year, basic_salary, advance_salary, leave_deduction, late_deduction, bonus, other_deduction, other_deduction_details || null, net_salary, remarks]
    );
    return result.insertId;
  },

  async markPaid(id, paid_date) {
    await db.query(`UPDATE salary_history SET status='paid', paid_date=? WHERE id=?`, [paid_date, id]);
  },

  async remove(id) {
    await db.query('DELETE FROM salary_history WHERE id = ?', [id]);
  },

  async getUpcomingSalaryDates() {
    const [rows] = await db.query(
      `SELECT id, full_name, job_position, basic_salary, salary_date FROM employees
       WHERE status = 'active' ORDER BY salary_date ASC`
    );
    return rows;
  },

  async getTotalDueForMonth(month_year) {
    const [rows] = await db.query(
      `SELECT COALESCE(SUM(net_salary),0) AS total FROM salary_history WHERE month_year = ? AND status = 'pending'`,
      [month_year]
    );
    return rows[0].total;
  }
};

module.exports = SalaryModel;
