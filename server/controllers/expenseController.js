const ExpenseModel = require('../models/expenseModel');

exports.getAll = async (req, res, next) => {
  try {
    res.json({ success: true, data: await ExpenseModel.getAll() });
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const expense = await ExpenseModel.getById(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found.' });
    res.json({ success: true, data: expense });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { expense_date, category, description, amount, paid_to } = req.body;
    if (!expense_date || !category || !amount) {
      return res.status(400).json({ success: false, message: 'Date, category and amount are required.' });
    }
    const receipt_file = req.file ? `/uploads/${req.file.filename}` : null;
    const id = await ExpenseModel.create({ expense_date, category, description, amount, paid_to, receipt_file, created_by: req.user.id });
    res.status(201).json({ success: true, message: 'Expense recorded successfully.', id });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const receipt_file = req.file ? `/uploads/${req.file.filename}` : null;
    await ExpenseModel.update(req.params.id, { ...req.body, receipt_file });
    res.json({ success: true, message: 'Expense updated successfully.' });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    await ExpenseModel.remove(req.params.id);
    res.json({ success: true, message: 'Expense deleted successfully.' });
  } catch (err) { next(err); }
};
