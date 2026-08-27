const db = require('../config/db');
const ShopModel = require('./shopModel');

const DeliveryModel = {
  async getAll() {
    const [rows] = await db.query(
      `SELECT d.*, s.shop_name FROM deliveries d
       JOIN shops s ON s.id = d.shop_id
       ORDER BY d.delivery_date DESC, d.id DESC`
    );
    return rows;
  },

  async getById(id) {
    const [[delivery]] = await db.query(
      `SELECT d.*, s.shop_name, s.phone, s.address FROM deliveries d
       JOIN shops s ON s.id = d.shop_id WHERE d.id = ?`,
      [id]
    );
    if (!delivery) return null;
    const [items] = await db.query('SELECT * FROM delivery_items WHERE delivery_id = ?', [id]);
    delivery.items = items;
    return delivery;
  },

  // Create a full invoice with unlimited line items in a single transaction
  async create({ invoice_number, shop_id, delivery_date, payment_method, paid_amount, remarks, created_by, items }) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const grand_total = items.reduce((sum, i) => sum + Number(i.weight_kg) * Number(i.price_per_kg), 0);
      const balance = grand_total - Number(paid_amount || 0);

      const [result] = await conn.query(
        `INSERT INTO deliveries (invoice_number, shop_id, delivery_date, payment_method, grand_total, paid_amount, balance, remarks, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [invoice_number, shop_id, delivery_date, payment_method, grand_total, paid_amount || 0, balance, remarks, created_by]
      );
      const deliveryId = result.insertId;

      for (const item of items) {
        const subtotal = Number(item.weight_kg) * Number(item.price_per_kg);
        await conn.query(
          `INSERT INTO delivery_items (delivery_id, chicken_type, weight_kg, price_per_kg, subtotal) VALUES (?, ?, ?, ?, ?)`,
          [deliveryId, item.chicken_type, item.weight_kg, item.price_per_kg, subtotal]
        );
      }

      await conn.commit();
      await ShopModel.recalculateBalance(shop_id);
      return deliveryId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async update(id, { shop_id, delivery_date, payment_method, paid_amount, remarks, items }) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();

      const grand_total = items.reduce((sum, i) => sum + Number(i.weight_kg) * Number(i.price_per_kg), 0);
      const balance = grand_total - Number(paid_amount || 0);

      await conn.query(
        `UPDATE deliveries SET shop_id=?, delivery_date=?, payment_method=?, grand_total=?, paid_amount=?, balance=?, remarks=? WHERE id=?`,
        [shop_id, delivery_date, payment_method, grand_total, paid_amount || 0, balance, remarks, id]
      );

      await conn.query('DELETE FROM delivery_items WHERE delivery_id = ?', [id]);
      for (const item of items) {
        const subtotal = Number(item.weight_kg) * Number(item.price_per_kg);
        await conn.query(
          `INSERT INTO delivery_items (delivery_id, chicken_type, weight_kg, price_per_kg, subtotal) VALUES (?, ?, ?, ?, ?)`,
          [id, item.chicken_type, item.weight_kg, item.price_per_kg, subtotal]
        );
      }

      await conn.commit();
      await ShopModel.recalculateBalance(shop_id);
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async remove(id) {
    const [[row]] = await db.query('SELECT shop_id FROM deliveries WHERE id = ?', [id]);
    await db.query('DELETE FROM deliveries WHERE id = ?', [id]);
    if (row) await ShopModel.recalculateBalance(row.shop_id);
  },

  async search({ invoice, shop, chickenType, dateFrom, dateTo, paymentMethod }) {
    let sql = `SELECT DISTINCT d.*, s.shop_name FROM deliveries d
               JOIN shops s ON s.id = d.shop_id
               LEFT JOIN delivery_items di ON di.delivery_id = d.id WHERE 1=1`;
    const params = [];

    if (invoice) { sql += ' AND d.invoice_number LIKE ?'; params.push(`%${invoice}%`); }
    if (shop) { sql += ' AND s.shop_name LIKE ?'; params.push(`%${shop}%`); }
    if (chickenType) { sql += ' AND di.chicken_type LIKE ?'; params.push(`%${chickenType}%`); }
    if (paymentMethod) { sql += ' AND d.payment_method = ?'; params.push(paymentMethod); }
    if (dateFrom) { sql += ' AND d.delivery_date >= ?'; params.push(dateFrom); }
    if (dateTo) { sql += ' AND d.delivery_date <= ?'; params.push(dateTo); }

    sql += ' ORDER BY d.delivery_date DESC';
    const [rows] = await db.query(sql, params);
    return rows;
  },

  async getStatsBetween(dateFrom, dateTo) {
    const [rows] = await db.query(
      `SELECT COALESCE(SUM(grand_total),0) AS total_sales,
              COALESCE(SUM(balance),0) AS total_outstanding,
              COUNT(*) AS total_deliveries
       FROM deliveries WHERE delivery_date BETWEEN ? AND ?`,
      [dateFrom, dateTo]
    );
    return rows[0];
  },

  async totalKgSoldBetween(dateFrom, dateTo) {
    const [rows] = await db.query(
      `SELECT COALESCE(SUM(di.weight_kg),0) AS total_kg
       FROM delivery_items di JOIN deliveries d ON d.id = di.delivery_id
       WHERE d.delivery_date BETWEEN ? AND ?`,
      [dateFrom, dateTo]
    );
    return rows[0].total_kg;
  },

  // Total kg delivered across ALL shops on a single day — used for the daily commission calc.
  async getTotalWeightByDate(date) {
    const [rows] = await db.query(
      `SELECT COALESCE(SUM(di.weight_kg),0) AS total_kg
       FROM delivery_items di JOIN deliveries d ON d.id = di.delivery_id
       WHERE d.delivery_date = ?`,
      [date]
    );
    return rows[0].total_kg;
  },

  async topChickenType(limit = 5) {
    const [rows] = await db.query(
      `SELECT chicken_type, SUM(weight_kg) AS total_kg
       FROM delivery_items GROUP BY chicken_type ORDER BY total_kg DESC LIMIT ?`,
      [limit]
    );
    return rows;
  },

  async salesChartData(days = 30) {
    const [rows] = await db.query(
      `SELECT delivery_date, SUM(grand_total) AS total
       FROM deliveries
       WHERE delivery_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
       GROUP BY delivery_date ORDER BY delivery_date ASC`,
      [days]
    );
    return rows;
  }
};

module.exports = DeliveryModel;
