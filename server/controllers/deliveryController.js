const DeliveryModel = require('../models/deliveryModel');
const PaymentModel = require('../models/paymentModel');
const ShopModel = require('../models/shopModel');
const ExpenseModel = require('../models/expenseModel');
const SettingsModel = require('../models/settingsModel');
const db = require('../config/db');
const generateInvoiceNumber = require('../utils/generateInvoiceNumber');

exports.getAll = async (req, res, next) => {
  try {
    res.json({ success: true, data: await DeliveryModel.getAll() });
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const delivery = await DeliveryModel.getById(req.params.id);
    if (!delivery) return res.status(404).json({ success: false, message: 'Delivery not found.' });
    res.json({ success: true, data: delivery });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { shop_id, delivery_date, payment_method, paid_amount, remarks, items } = req.body;

    if (!shop_id || !delivery_date || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Shop, date and at least one item are required.' });
    }

    const invoice_number = await generateInvoiceNumber();
    const id = await DeliveryModel.create({
      invoice_number, shop_id, delivery_date, payment_method, paid_amount, remarks,
      created_by: req.user.id, items
    });

    res.status(201).json({ success: true, message: 'Delivery invoice saved successfully.', id, invoice_number });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const { shop_id, delivery_date, payment_method, paid_amount, remarks, items } = req.body;
    await DeliveryModel.update(req.params.id, { shop_id, delivery_date, payment_method, paid_amount, remarks, items });
    res.json({ success: true, message: 'Delivery updated successfully.' });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    await DeliveryModel.remove(req.params.id);
    res.json({ success: true, message: 'Delivery deleted successfully.' });
  } catch (err) { next(err); }
};

exports.search = async (req, res, next) => {
  try {
    const { invoice, shop, chickenType, dateFrom, dateTo, paymentMethod } = req.query;
    const results = await DeliveryModel.search({ invoice, shop, chickenType, dateFrom, dateTo, paymentMethod });
    res.json({ success: true, data: results });
  } catch (err) { next(err); }
};

// ---------------- Incremental Payments (for credit/partial-paid invoices) ----------------

// GET /api/deliveries/:id/payments
exports.getPayments = async (req, res, next) => {
  try {
    const payments = await PaymentModel.getByDelivery(req.params.id);
    res.json({ success: true, data: payments });
  } catch (err) { next(err); }
};

// POST /api/deliveries/:id/payments
// Records one more payment against an existing invoice (e.g. total 25,000 →
// customer pays 10,000 now, then 5,000 later — each call adds one entry here
// and reduces the invoice's balance, without touching earlier payments).
exports.addPayment = async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    const { id } = req.params;
    const { payment_date, amount, method, reference_no, remarks } = req.body;

    if (!payment_date || !amount) {
      return res.status(400).json({ success: false, message: 'Payment date and amount are required.' });
    }

    const delivery = await DeliveryModel.getById(id);
    if (!delivery) return res.status(404).json({ success: false, message: 'Delivery not found.' });

    const amt = Number(amount);
    if (!(amt > 0)) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than zero.' });
    }
    if (amt > Number(delivery.balance) + 0.01) {
      return res.status(400).json({ success: false, message: `Amount exceeds the remaining balance of ${delivery.balance}.` });
    }

    await conn.beginTransaction();

    await PaymentModel.create({
      shop_id: delivery.shop_id, delivery_id: id, payment_date, amount: amt,
      method: method || 'Cash', reference_no, remarks, created_by: req.user.id
    }, conn);

    const newPaid = Number(delivery.paid_amount) + amt;
    const newBalance = Number(delivery.grand_total) - newPaid;
    await conn.query('UPDATE deliveries SET paid_amount = ?, balance = ? WHERE id = ?', [newPaid, newBalance, id]);

    await conn.commit();
    await ShopModel.recalculateBalance(delivery.shop_id);

    res.status(201).json({ success: true, message: 'Payment recorded successfully.', newPaid, newBalance });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

// DELETE /api/deliveries/:id/payments/:paymentId
// Reverses a mistakenly-recorded payment: removes the entry and restores
// the amount back onto the invoice's balance.
exports.removePayment = async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    const { id, paymentId } = req.params;
    const payment = await PaymentModel.getById(paymentId);
    if (!payment || String(payment.delivery_id) !== String(id)) {
      return res.status(404).json({ success: false, message: 'Payment not found for this invoice.' });
    }

    const delivery = await DeliveryModel.getById(id);
    if (!delivery) return res.status(404).json({ success: false, message: 'Delivery not found.' });

    await conn.beginTransaction();
    await PaymentModel.remove(paymentId, conn);

    const newPaid = Number(delivery.paid_amount) - Number(payment.amount);
    const newBalance = Number(delivery.grand_total) - newPaid;
    await conn.query('UPDATE deliveries SET paid_amount = ?, balance = ? WHERE id = ?', [newPaid, newBalance, id]);

    await conn.commit();
    await ShopModel.recalculateBalance(delivery.shop_id);

    res.json({ success: true, message: 'Payment removed successfully.' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

// ---------------- Daily Delivery Cost Summary (commission + fuel + helper) ----------------

// GET /api/deliveries/daily-summary?date=YYYY-MM-DD
exports.getDailySummary = async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);

    const [totalWeight, settings, fuelCost, helperCost] = await Promise.all([
      DeliveryModel.totalKgSoldBetween(date, date),
      SettingsModel.get(),
      ExpenseModel.getTotalByCategoryBetween('Fuel', date, date),
      ExpenseModel.getTotalByCategoryBetween('Helper Payment', date, date)
    ]);

    const commissionRate = Number(settings?.commission_rate ?? 0.25);
    const commission = Number(totalWeight) * commissionRate;
    const grandTotal = commission + Number(fuelCost) + Number(helperCost);

    res.json({
      success: true,
      data: { date, totalWeight: Number(totalWeight), commissionRate, commission, fuelCost: Number(fuelCost), helperCost: Number(helperCost), grandTotal }
    });
  } catch (err) { next(err); }
};
