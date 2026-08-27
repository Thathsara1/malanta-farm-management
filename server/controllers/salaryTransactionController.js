const SalaryTransactionModel = require('../models/salaryTransactionModel');

exports.getAll = async (req, res, next) => {
  try {
    const { employee_id, month_year } = req.query;
    const data = await SalaryTransactionModel.getAll({ employee_id, month_year });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { employee_id, transaction_date, type, amount, remarks } = req.body;

    if (!employee_id || !transaction_date || !type || !amount) {
      return res.status(400).json({ success: false, message: 'Employee, date, type and amount are required.' });
    }
    if (!['advance', 'leave'].includes(type)) {
      return res.status(400).json({ success: false, message: "Type must be 'advance' or 'leave'." });
    }

    const id = await SalaryTransactionModel.create({
      employee_id, transaction_date, type, amount, remarks, created_by: req.user.id
    });
    res.status(201).json({ success: true, message: 'Entry recorded successfully.', id });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    await SalaryTransactionModel.remove(req.params.id);
    res.json({ success: true, message: 'Entry deleted successfully.' });
  } catch (err) { next(err); }
};

// GET /api/salary-transactions/summary?employee_id=&month_year=
exports.getMonthSummary = async (req, res, next) => {
  try {
    const { employee_id, month_year } = req.query;
    if (!employee_id || !month_year) {
      return res.status(400).json({ success: false, message: 'employee_id and month_year are required.' });
    }
    const summary = await SalaryTransactionModel.getMonthSummary(employee_id, month_year);
    res.json({ success: true, data: summary });
  } catch (err) { next(err); }
};
