const MyShopModel = require('../models/myShopModel');

exports.getAll = async (req, res, next) => {
  try {
    const { dateFrom, dateTo } = req.query;
    const data = await MyShopModel.getAll({ dateFrom, dateTo });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.getSummary = async (req, res, next) => {
  try {
    const { dateFrom, dateTo } = req.query;
    const data = await MyShopModel.getSummary({ dateFrom, dateTo });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { entry_date, weight_kg, price_per_kg } = req.body;
    if (!entry_date || !weight_kg || !price_per_kg) {
      return res.status(400).json({ success: false, message: 'Date, weight and price per kg are required.' });
    }
    const id = await MyShopModel.create({ ...req.body, created_by: req.user.id });
    res.status(201).json({ success: true, message: 'Entry recorded successfully.', id });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    await MyShopModel.update(req.params.id, req.body);
    res.json({ success: true, message: 'Entry updated successfully.' });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    await MyShopModel.remove(req.params.id);
    res.json({ success: true, message: 'Entry deleted successfully.' });
  } catch (err) { next(err); }
};
