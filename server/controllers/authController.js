const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const UserModel = require('../models/userModel');
require('dotenv').config();

// POST /api/auth/register  (admin creates new staff accounts)
exports.register = async (req, res, next) => {
  try {
    const { full_name, username, email, password, role } = req.body;

    if (!full_name || !username || !password) {
      return res.status(400).json({ success: false, message: 'Full name, username and password are required.' });
    }

    const existing = await UserModel.findByUsername(username);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Username already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    const userId = await UserModel.create({ full_name, username, email, password: hashedPassword, role });

    res.status(201).json({ success: true, message: 'User registered successfully.', userId });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password are required.' });
    }

    const user = await UserModel.findByUsername(username);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'This account has been deactivated.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, full_name: user.full_name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    await UserModel.updateLastLogin(user.id);

    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: { id: user.id, full_name: user.full_name, username: user.username, role: user.role, photo: user.photo }
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await UserModel.findByEmail(email);

    // Always respond the same way to avoid leaking which emails exist
    if (!user) {
      return res.json({ success: true, message: 'If that email exists, a reset link has been generated.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await UserModel.setResetToken(user.id, token, expires);

    // In production: email this link to the user via a mail service (nodemailer, SES, etc.)
    // For now we return it directly so the frontend/dev can use it.
    res.json({
      success: true,
      message: 'Password reset token generated.',
      resetToken: token // remove this in production once email sending is wired up
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ success: false, message: 'Token and new password are required.' });
    }

    const user = await UserModel.findByResetToken(token);
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    await UserModel.updatePassword(user.id, hashedPassword);

    res.json({ success: true, message: 'Password has been reset successfully.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
exports.getProfile = async (req, res, next) => {
  try {
    const user = await UserModel.findById(req.user.id);
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// PUT /api/auth/change-password — for a logged-in user changing their own password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current password and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    const user = await UserModel.findByIdWithPassword(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    await UserModel.updatePassword(user.id, hashedPassword);

    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/users — admin only, for the Settings > User Management screen
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await UserModel.getAll();
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
};

// PUT /api/auth/users/:id/status — admin only, activate/deactivate an account
exports.updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({ success: false, message: "Status must be 'active' or 'inactive'." });
    }
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own account.' });
    }
    await UserModel.updateStatus(req.params.id, status);
    res.json({ success: true, message: 'User status updated successfully.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout  (client just deletes the token; endpoint kept for completeness/blacklisting later)
exports.logout = (req, res) => {
  res.json({ success: true, message: 'Logged out successfully.' });
};
