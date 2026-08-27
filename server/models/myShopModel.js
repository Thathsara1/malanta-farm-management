const db = require('../config/db');

const MyShopModel = {
  async getAll({ dateFrom, dateTo } = {}) {
    let sql = 'SELECT * FROM my_shop_entries WHERE 1=1';
    const params = [];
    if (dateFrom) { sql += ' AND entry_date >= ?'; params.push(dateFrom); }
    if (dateTo) { sql += ' AND entry_date <= ?'; params.push(dateTo); }
    sql += ' ORDER BY entry_date DESC, id DESC';
    const [rows] = await db.query(sql, params);
    return rows;
  },

  async getById(id) {
    const [rows] = await db.query('SELECT * FROM my_shop_entries WHERE id = ?', [id]);
    return rows[0];
  },

  async create(data) {
    const { entry_date, chicken_type, weight_kg, price_per_kg, payment_status, payment_method, remarks, created_by } = data;
    const subtotal = Number(weight_kg) * Number(price_per_kg);
    const [result] = await db.query(
      `INSERT INTO my_shop_entries (entry_date, chicken_type, weight_kg, price_per_kg, subtotal, payment_status, payment_method, remarks, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [entry_date, chicken_type || 'Chicken', weight_kg, price_per_kg, subtotal, payment_status || 'unpaid', payment_method || null, remarks || null, created_by]
    );
    return result.insertId;
  },

  async update(id, data) {
    const { entry_date, chicken_type, weight_kg, price_per_kg, payment_status, payment_method, remarks } = data;
    const subtotal = Number(weight_kg) * Number(price_per_kg);
    await db.query(
      `UPDATE my_shop_entries SET entry_date=?, chicken_type=?, weight_kg=?, price_per_kg=?, subtotal=?, payment_status=?, payment_method=?, remarks=? WHERE id=?`,
      [entry_date, chicken_type || 'Chicken', weight_kg, price_per_kg, subtotal, payment_status || 'unpaid', payment_method || null, remarks || null, id]
    );
  },

  async remove(id) {
    await db.query('DELETE FROM my_shop_entries WHERE id = ?', [id]);
  },

  async getSummary({ dateFrom, dateTo } = {}) {
    let sql = `SELECT
                 COALESCE(SUM(weight_kg),0) AS total_kg,
                 COALESCE(SUM(subtotal),0) AS total_amount,
                 COALESCE(SUM(CASE WHEN payment_status = 'unpaid' THEN subtotal ELSE 0 END),0) AS total_due
               FROM my_shop_entries WHERE 1=1`;
    const params = [];
    if (dateFrom) { sql += ' AND entry_date >= ?'; params.push(dateFrom); }
    if (dateTo) { sql += ' AND entry_date <= ?'; params.push(dateTo); }
    const [rows] = await db.query(sql, params);
    return rows[0];
  }
};

module.exports = MyShopModel;
