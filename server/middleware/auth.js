/**
 * Authentication & Role-based Authorization Middleware
 */
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Verify JWT token from Authorization header
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Invalid or expired token.' });
    }
    req.user = decoded; // { id, username, role }
    next();
  });
}

// Restrict route to specific roles, e.g. authorizeRoles('admin', 'manager')
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
    }
    next();
  };
}

module.exports = { verifyToken, authorizeRoles };
