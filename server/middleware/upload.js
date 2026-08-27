/**
 * Multer configuration for file uploads (employee photos, receipts, logos).
 */
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// When packaged as an Electron desktop app, the code (including this file)
// lives inside a read-only "app.asar" archive — you cannot create new folders
// or write files there. electron/main.js sets UPLOAD_DIR to a real writable
// folder (the OS's per-app "userData" directory) before the server starts.
// Falls back to a plain local "uploads" folder for normal web/server use.
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
try {
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
} catch (err) {
  // Don't let a bad upload path take down the entire app on startup — log it
  // clearly and let photo/receipt uploads fail gracefully instead, since every
  // other feature (deliveries, salary, reports, etc.) has nothing to do with this.
  console.error('⚠️  Could not create upload directory at:', uploadDir);
  console.error('    Photo/receipt uploads will not work until this is fixed:', err.message);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|pdf/;
  const isValidExt = allowed.test(path.extname(file.originalname).toLowerCase());
  const isValidMime = allowed.test(file.mimetype);
  if (isValidExt && isValidMime) return cb(null, true);
  cb(new Error('Only image files (jpg, png, gif) or PDF receipts are allowed.'));
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter
});

module.exports = upload;
