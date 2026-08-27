const SettingsModel = require('../models/settingsModel');

exports.getSettings = async (req, res, next) => {
  try {
    const settings = await SettingsModel.get();
    res.json({ success: true, data: settings });
  } catch (err) { next(err); }
};

exports.updateCommissionRate = async (req, res, next) => {
  try {
    const { commission_rate } = req.body;
    const rate = Number(commission_rate);
    if (isNaN(rate) || rate < 0) {
      return res.status(400).json({ success: false, message: 'Commission rate must be a valid positive number.' });
    }
    await SettingsModel.updateCommissionRate(rate);
    res.json({ success: true, message: 'Commission rate updated successfully.', commission_rate: rate });
  } catch (err) { next(err); }
};
