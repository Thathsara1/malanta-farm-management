const SalaryModel = require('../models/salaryModel');

exports.getAll = async (req, res, next) => {
  try {
    res.json({ success: true, data: await SalaryModel.getAll() });
  } catch (err) { next(err); }
};

exports.getByEmployee = async (req, res, next) => {
  try {
    res.json({ success: true, data: await SalaryModel.getByEmployee(req.params.employeeId) });
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const record = await SalaryModel.getById(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: 'Salary record not found.' });
    res.json({ success: true, data: record });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { employee_id, month_year, basic_salary } = req.body;
    if (!employee_id || !month_year || !basic_salary) {
      return res.status(400).json({ success: false, message: 'Employee, month and basic salary are required.' });
    }
    const id = await SalaryModel.create(req.body);
    res.status(201).json({ success: true, message: 'Salary record created successfully.', id });
  } catch (err) { next(err); }
};

exports.markPaid = async (req, res, next) => {
  try {
    const { paid_date } = req.body;
    await SalaryModel.markPaid(req.params.id, paid_date || new Date());
    res.json({ success: true, message: 'Salary marked as paid.' });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    await SalaryModel.remove(req.params.id);
    res.json({ success: true, message: 'Salary record deleted.' });
  } catch (err) { next(err); }
};
