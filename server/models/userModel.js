const db = require('../config/db');

const UserModel = {
  async findByUsername(username) {
    const [rows] = await db.query('SELECT * FROM users WHERE username = ? LIMIT 1', [username]);
    return rows[0];
  },

  async findByEmail(email) {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    return rows[0];
  },

  async findById(id) {
    const [rows] = await db.query(
      'SELECT id, full_name, username, email, role, photo, status, last_login, created_at FROM users WHERE id = ?',
      [id]
    );
    return rows[0];
  },

  async create({ full_name, username, email, password, role }) {
    const [result] = await db.query(
      `INSERT INTO users (full_name, username, email, password, role) VALUES (?, ?, ?, ?, ?)`,
      [full_name, username, email, password, role || 'bookkeeper']
    );
    return result.insertId;
  },

  async updateLastLogin(id) {
    await db.query('UPDATE users SET last_login = NOW() WHERE id = ?', [id]);
  },

  async setResetToken(id, token, expires) {
    await db.query('UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?', [token, expires, id]);
  },

  async findByResetToken(token) {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE reset_token = ? AND reset_token_expires > NOW() LIMIT 1',
      [token]
    );
    return rows[0];
  },

  async updatePassword(id, hashedPassword) {
    await db.query(
      'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
      [hashedPassword, id]
    );
  },

  async findByIdWithPassword(id) {
    const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
    return rows[0];
  },

  async updateStatus(id, status) {
    await db.query('UPDATE users SET status = ? WHERE id = ?', [status, id]);
  },

  async getAll() {
    const [rows] = await db.query(
      'SELECT id, full_name, username, email, role, status, created_at FROM users ORDER BY id DESC'
    );
    return rows;
  }
};

module.exports = UserModel;
