const ShopModel = require('../models/shopModel');

exports.getAll = async (req, res, next) => {
  try {
    res.json({ success: true, data: await ShopModel.getAll() });
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const shop = await ShopModel.getById(req.params.id);
    if (!shop) return res.status(404).json({ success: false, message: 'Shop not found.' });
    res.json({ success: true, data: shop });
  } catch (err) { next(err); }
};

exports.create = async (req, res, next) => {
  try {
    const { shop_name, owner_name, address, phone, email, credit_limit, employee_id } = req.body;
    if (!shop_name) return res.status(400).json({ success: false, message: 'Shop name is required.' });

    const shop_code = 'SHOP' + String(Date.now()).slice(-6);
    const id = await ShopModel.create({ shop_code, shop_name, owner_name, address, phone, email, credit_limit, employee_id });
    res.status(201).json({ success: true, message: 'Shop added successfully.', id });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    await ShopModel.update(req.params.id, req.body);
    res.json({ success: true, message: 'Shop updated successfully.' });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    await ShopModel.remove(req.params.id);
    res.json({ success: true, message: 'Shop deleted successfully.' });
  } catch (err) { next(err); }
};

exports.search = async (req, res, next) => {
  try {
    const { term } = req.query;
    res.json({ success: true, data: await ShopModel.search(term || '') });
  } catch (err) { next(err); }
};

exports.getLedger = async (req, res, next) => {
  try {
    res.json({ success: true, data: await ShopModel.getLedger(req.params.id) });
  } catch (err) { next(err); }
};

exports.assignEmployee = async (req, res, next) => {
  try {
    const { employee_id } = req.body;
    await ShopModel.assignEmployee(req.params.id, employee_id || null);
    res.json({ success: true, message: employee_id ? 'Shop linked to employee.' : 'Shop unlinked from employee.' });
  } catch (err) { next(err); }
};
