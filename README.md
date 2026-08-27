# 🐔 Malanta Farm Management System

A complete, production-ready full-stack management system for a chicken farm business — deliveries/invoicing, shop (customer) ledgers, employees, salary processing, expenses, dashboard analytics, and PDF/Excel reports. Built with Node.js/Express/MySQL on the backend and Bootstrap 5/Chart.js/DataTables on the frontend, with an optional Electron wrapper to run as a Windows desktop app.

---

## 1. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (ES6), Bootstrap 5, Chart.js, DataTables, SweetAlert2, Font Awesome |
| Backend | Node.js, Express.js (MVC + REST API) |
| Database | MySQL |
| Auth | JWT + bcrypt password hashing |
| File Upload | Multer |
| Reports | PDFKit (PDF), ExcelJS (Excel) |
| Desktop | Electron (Windows installer via electron-builder) |

---

## 2. Folder Structure

```
malanta-farm-management/
├── client/                     # Frontend (static, served by Express)
│   ├── assets/
│   │   ├── css/style.css
│   │   ├── js/                 # api.js, layout.js, and one JS file per page
│   │   └── images/
│   └── pages/
│       ├── login/index.html
│       ├── dashboard/index.html
│       ├── deliveries/index.html
│       ├── shops/index.html
│       ├── employees/index.html
│       ├── salary/index.html
│       ├── expenses/index.html
│       └── reports/index.html
├── server/                     # Backend (MVC)
│   ├── config/db.js            # MySQL connection pool
│   ├── controllers/            # Business logic per module
│   ├── models/                 # Data access layer (DAO-style, raw SQL via mysql2)
│   ├── routes/                 # Express route definitions
│   ├── middleware/              # auth (JWT), upload (multer), error handling
│   ├── utils/                  # helper scripts (invoice numbers, password hash generator)
│   ├── database/
│   │   ├── schema.sql          # Full CREATE TABLE script (ChickenFarmDB)
│   │   └── seed.sql            # Sample data
│   ├── uploads/                # Uploaded employee photos / receipts (created at runtime)
│   ├── .env.example
│   └── app.js                  # Express entry point
├── electron/main.js            # Electron desktop wrapper
├── package.json
└── README.md
```

---

## 3. Database Setup

1. Install MySQL (5.7+ or 8.x) if you don't have it.
2. Log into MySQL and run the schema:
   ```bash
   mysql -u root -p < server/database/schema.sql
   mysql -u root -p < server/database/seed.sql
   ```
   This creates the `ChickenFarmDB` database with all 10 tables (`users`, `employees`, `salary_history`, `shops`, `deliveries`, `delivery_items`, `expenses`, `payments`, `notifications`, `settings`) plus sample shops, employees, and one invoice.

3. **Important:** the seed file inserts a placeholder password hash for the `admin` user. Generate a real one before logging in:
   ```bash
   node server/utils/generateHash.js YourChosenPassword
   ```
   Copy the printed hash and run in MySQL:
   ```sql
   UPDATE users SET password = 'PASTE_HASH_HERE' WHERE username = 'admin';
   ```

---

## 4. Backend Setup

**This project now works fully offline.** All frontend libraries (Bootstrap, Font Awesome, jQuery, DataTables, Chart.js, SweetAlert2) are bundled locally under `client/assets/vendor/` instead of loading from CDNs, and this package includes a pre-installed `node_modules/` folder — so on the target machine you do **not** need internet access or even `npm install` to run it. The only thing you still need locally is MySQL itself (see section 3).

```bash
cd malanta-farm-management
cp server/.env.example server/.env
```

Edit `server/.env` with your real MySQL credentials and a long random `JWT_SECRET`.

Run the server:
```bash
npm start          # production
npm run dev         # with nodemon auto-reload (dev) — requires devDependencies, see note below
```

> **Note:** `node_modules` in this package only includes production dependencies (Express, MySQL driver, JWT, etc.) — enough to run `npm start`. Dev tools like `nodemon` and `electron-builder` are not included to keep the package small. If you want those, run `npm install` once while online (see section 5).

The server starts on `http://localhost:5000` by default and **also serves the frontend** from `/client`, so you can open `http://localhost:5000` directly in a browser — no separate frontend server needed.

Log in with:
- Username: `admin`
- Password: whatever you set in step 3 above.

---

## 5. Running as a Windows Desktop App (Electron)

The system can run as a standalone desktop app with no browser required.

Electron and electron-builder are dev-only tools and are **not** included in this offline package's `node_modules` (to keep it small). Building the desktop installer requires internet access once, to fetch these:

```bash
npm install
```

1. Make sure MySQL is installed and running on the target Windows machine (or point `.env` at a remote MySQL server).
2. Test it locally first:
   ```bash
   npm run electron
   ```
   This boots the Express server internally and opens it in a native window.
3. Build a Windows installer (`.exe`):
   ```bash
   npm run electron:build
   ```
   The installer will be generated in the `dist/` folder. Run it on any Windows PC to install the app as a normal desktop program (Start Menu shortcut, uninstaller, etc.). Once built, that `.exe` runs fully offline on any Windows machine — no internet or Node.js installation needed there.

**Notes for the Windows build:**
- Add a real `.ico` file at `client/assets/images/icon.ico` before building (a default one isn't included).
- Because MySQL isn't bundled, either (a) install MySQL Server on the same Windows machine and set `DB_HOST=localhost` in `.env`, or (b) point `.env` at a shared/remote MySQL server so multiple installed clients share one database.
- `.env` is read at runtime — ship it alongside the installed app or bake production values into `electron/main.js` via `process.env` before requiring `server/app.js`.

---

## 6. REST API Overview

All endpoints are prefixed with `/api` and (except `/auth/login`) require an `Authorization: Bearer <token>` header.

| Module | Base Route |
|---|---|
| Auth | `/api/auth` (login, register, forgot/reset password, me, logout) |
| Employees | `/api/employees` |
| Shops | `/api/shops` (+ `/:id/ledger` for customer ledger) |
| Deliveries | `/api/deliveries` (+ `/search`) |
| Expenses | `/api/expenses` |
| Salaries | `/api/salaries` (+ `/employee/:id`, `/:id/pay`) |
| Dashboard | `/api/dashboard/summary`, `/api/dashboard/charts?type=daily|monthly|expense|chicken` |
| Reports | `/api/reports/:type?dateFrom=&dateTo=&format=json|pdf|excel` (types: `sales`, `expense`, `salary`, `outstanding`, `profit`) |

Roles: `admin`, `manager`, `bookkeeper` — enforced via middleware on sensitive routes (e.g. only `admin` can delete records or register new users).

---

## 7. Security Features Implemented

- JWT authentication with role-based route guards
- Bcrypt password hashing
- Helmet HTTP security headers
- CORS configuration
- Express rate limiting
- Parameterized SQL queries (no string concatenation → SQL injection protection)
- Centralized error handler (hides stack traces in production)
- File upload validation (type + size limits via Multer)

---

## 8. What's Included vs. Suggested Next Steps

**Included and working end-to-end:** authentication, dashboard with live KPIs/charts, full delivery/invoice module with unlimited line items and printable invoices, shop management with customer ledger, employee management with photo upload, salary processing, expense tracking, and PDF/Excel report exports.

**Good next additions** (not built out yet, straightforward to add on this foundation):
- Notifications bell wired to the `notifications` table (schema/API hooks already exist)
- Settings page UI for company name/logo/theme/currency (table + backend logic can be added the same way as other modules)
- Database backup/restore buttons (can shell out to `mysqldump`/`mysql` from a new controller)
- Dark mode toggle (CSS classes for `.dark-mode` are already in `style.css`, just needs a toggle button wired to `document.body.classList`)

If you'd like, I can build any of these out next — just say which one.
