const db = require('../config/db');

const EmployeeModel = {
  async getAll() {
    const [rows] = await db.query('SELECT * FROM employees ORDER BY id DESC');
    return rows;
  },

  async getById(id) {
    const [rows] = await db.query('SELECT * FROM employees WHERE id = ?', [id]);
    return rows[0];
  },

  async create(data) {
    const { employee_code, full_name, nic, phone, address, job_position, basic_salary, salary_date, status, photo } = data;
    const [result] = await db.query(
      `INSERT INTO employees (employee_code, full_name, nic, phone, address, job_position, basic_salary, salary_date, status, photo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [employee_code, full_name, nic, phone, address, job_position, basic_salary, salary_date || 1, status || 'active', photo || null]
    );
    return result.insertId;
  },

  async update(id, data) {
    const { full_name, nic, phone, address, job_position, basic_salary, salary_date, status, photo } = data;
    await db.query(
      `UPDATE employees SET full_name=?, nic=?, phone=?, address=?, job_position=?, basic_salary=?, salary_date=?, status=?,
       photo = COALESCE(?, photo) WHERE id=?`,
      [full_name, nic, phone, address, job_position, basic_salary, salary_date, status, photo || null, id]
    );
  },

  async remove(id) {
    await db.query('DELETE FROM employees WHERE id = ?', [id]);
  },

  async search(term) {
    const like = `%${term}%`;
    const [rows] = await db.query(
      `SELECT * FROM employees WHERE full_name LIKE ? OR nic LIKE ? OR job_position LIKE ? OR employee_code LIKE ?`,
      [like, like, like, like]
    );
    return rows;
  },

  async countActive() {
    const [rows] = await db.query(`SELECT COUNT(*) AS count FROM employees WHERE status = 'active'`);
    return rows[0].count;
  }
};

module.exports = EmployeeModel;
