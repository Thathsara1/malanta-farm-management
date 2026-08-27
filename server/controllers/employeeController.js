const EmployeeModel = require('../models/employeeModel');

exports.getAll = async (req, res, next) => {
  try {
    const employees = await EmployeeModel.getAll();
    res.json({ success: true, data: employees });
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const employee = await EmployeeModel.getById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found.' });
    res.json({ success: true, data: employee });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { full_name, nic, phone, address, job_position, basic_salary, salary_date, status } = req.body;
    if (!full_name || !nic || !basic_salary) {
      return res.status(400).json({ success: false, message: 'Full name, NIC and basic salary are required.' });
    }

    const employee_code = 'EMP' + String(Date.now()).slice(-6);
    const photo = req.file ? `/uploads/${req.file.filename}` : null;

    const id = await EmployeeModel.create({
      employee_code, full_name, nic, phone, address, job_position, basic_salary, salary_date, status, photo
    });
    res.status(201).json({ success: true, message: 'Employee added successfully.', id });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const photo = req.file ? `/uploads/${req.file.filename}` : null;
    await EmployeeModel.update(req.params.id, { ...req.body, photo });
    res.json({ success: true, message: 'Employee updated successfully.' });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    await EmployeeModel.remove(req.params.id);
    res.json({ success: true, message: 'Employee deleted successfully.' });
  } catch (err) { next(err); }
};

exports.search = async (req, res, next) => {
  try {
    const { term } = req.query;
    const results = await EmployeeModel.search(term || '');
    res.json({ success: true, data: results });
  } catch (err) { next(err); }
};
