const db = require('../config/db');

const SettingsModel = {
  async get() {
    const [rows] = await db.query('SELECT * FROM settings ORDER BY id LIMIT 1');
    return rows[0];
  },

  async updateCommissionRate(rate) {
    await db.query('UPDATE settings SET commission_rate = ? ORDER BY id LIMIT 1', [rate]);
  }
};

module.exports = SettingsModel;
