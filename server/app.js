/**
 * Malanta Farm Management System - Backend Entry Point
 * MVC + REST API architecture (Node.js + Express + MySQL)
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const path = require('path');

const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

// ---------------------- Security Middleware ----------------------
// All frontend libraries (Bootstrap, Chart.js, SweetAlert2, DataTables, Font
// Awesome, jQuery) are now bundled locally under /assets/vendor for offline
// use, so the CSP only needs to allow 'self' — no external CDN hosts.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      fontSrc: ["'self'", 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  credentials: true
}));

const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 200,
  message: { success: false, message: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// ---------------------- Core Middleware ----------------------
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Serve uploaded files (employee photos, receipts) statically.
// Must match the same directory logic as server/middleware/upload.js —
// see that file for why this can't just be a fixed local path.
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadDir));

// Serve the frontend (client) statically so the whole app can run from one server
app.use(express.static(path.join(__dirname, '..', 'client')));

// ---------------------- API Routes ----------------------
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/employees', require('./routes/employeeRoutes'));
app.use('/api/shops', require('./routes/shopRoutes'));
app.use('/api/deliveries', require('./routes/deliveryRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/salaries', require('./routes/salaryRoutes'));
app.use('/api/salary-transactions', require('./routes/salaryTransactionRoutes'));
app.use('/api/my-shop', require('./routes/myShopRoutes'));
app.use('/api/settings', require('./routes/settingsRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Malanta Farm Management API is running.', timestamp: new Date() });
});

// Fallback to login page for any non-API route (so the app works as an SPA-ish shell)
app.get('*', (req, res, next) => {
  if (req.originalUrl.startsWith('/api')) return next();
  res.sendFile(path.join(__dirname, '..', 'client', 'pages', 'login', 'index.html'));
});

// ---------------------- Error Handling ----------------------
app.use(notFound);
app.use(errorHandler);

// ---------------------- Start Server ----------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🐔 Malanta Farm Management System running on http://localhost:${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}\n`);
});

module.exports = app;
