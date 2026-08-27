-- ============================================================
-- ChickenFarmDB - Complete Database Schema
-- Chicken Farm Management System
-- ============================================================

CREATE DATABASE IF NOT EXISTS ChickenFarmDB
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ChickenFarmDB;

-- ------------------------------------------------------------
-- 1. USERS  (Admin / Bookkeeper / Manager - role based)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(120) UNIQUE,
  password VARCHAR(255) NOT NULL,          -- bcrypt hash
  role ENUM('admin','bookkeeper','manager') NOT NULL DEFAULT 'bookkeeper',
  photo VARCHAR(255) DEFAULT NULL,
  status ENUM('active','inactive') DEFAULT 'active',
  reset_token VARCHAR(255) DEFAULT NULL,
  reset_token_expires DATETIME DEFAULT NULL,
  last_login DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. EMPLOYEES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_code VARCHAR(20) UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  nic VARCHAR(20) UNIQUE NOT NULL,
  phone VARCHAR(20),
  address VARCHAR(255),
  job_position VARCHAR(80),
  basic_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
  salary_date INT DEFAULT 1,               -- day of month 1-31
  status ENUM('active','inactive','terminated') DEFAULT 'active',
  photo VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. SALARY_HISTORY
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS salary_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  month_year VARCHAR(7) NOT NULL,          -- e.g. 2026-07
  basic_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
  advance_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
  leave_deduction DECIMAL(12,2) NOT NULL DEFAULT 0,
  late_deduction DECIMAL(12,2) NOT NULL DEFAULT 0,
  bonus DECIMAL(12,2) NOT NULL DEFAULT 0,
  other_deduction DECIMAL(12,2) NOT NULL DEFAULT 0,
  other_deduction_details TEXT NULL,        -- JSON breakdown of custom/extra deductions, e.g. [{"label":"Uniform","amount":500}]
  net_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('pending','paid') DEFAULT 'pending',
  paid_date DATE DEFAULT NULL,
  remarks VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_emp_month (employee_id, month_year),
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. SHOPS (Customers)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shops (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NULL,                      -- optional: set if this shop is owned/operated by a farm employee
  shop_code VARCHAR(20) UNIQUE,
  shop_name VARCHAR(120) NOT NULL,
  owner_name VARCHAR(100),
  address VARCHAR(255),
  phone VARCHAR(20),
  email VARCHAR(120),
  credit_limit DECIMAL(12,2) DEFAULT 0,
  current_balance DECIMAL(12,2) DEFAULT 0,   -- outstanding balance (derived, cached)
  status ENUM('active','inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. DELIVERIES (Invoice header)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS deliveries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number VARCHAR(30) UNIQUE NOT NULL,
  shop_id INT NOT NULL,
  delivery_date DATE NOT NULL,
  payment_method ENUM('Cash','Bank Transfer','Cheque','Credit') NOT NULL DEFAULT 'Cash',
  grand_total DECIMAL(14,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  balance DECIMAL(14,2) NOT NULL DEFAULT 0,
  remarks VARCHAR(255),
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (shop_id) REFERENCES shops(id),
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 6. DELIVERY_ITEMS (Invoice line items - unlimited rows)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS delivery_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  delivery_id INT NOT NULL,
  chicken_type VARCHAR(80) NOT NULL,        -- Broiler, Layer, Kuroiler, etc.
  weight_kg DECIMAL(10,2) NOT NULL,
  price_per_kg DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(14,2) NOT NULL,
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 7. EXPENSES
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  expense_date DATE NOT NULL,
  category ENUM('Fuel','Vehicle Maintenance','Electricity','Water','Food','Medicine','Labour','Helper Payment','Miscellaneous') NOT NULL,
  description VARCHAR(255),
  amount DECIMAL(12,2) NOT NULL,
  paid_to VARCHAR(120),
  receipt_file VARCHAR(255),
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 8. PAYMENTS (Shop payments against deliveries/credit)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  shop_id INT NOT NULL,
  delivery_id INT DEFAULT NULL,
  payment_date DATE NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  method ENUM('Cash','Bank Transfer','Cheque') NOT NULL DEFAULT 'Cash',
  reference_no VARCHAR(80),
  remarks VARCHAR(255),
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (shop_id) REFERENCES shops(id),
  FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 9. NOTIFICATIONS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type ENUM('salary_due','outstanding_payment','low_stock','backup_reminder','general') NOT NULL,
  title VARCHAR(150) NOT NULL,
  message VARCHAR(500),
  is_read BOOLEAN DEFAULT FALSE,
  target_user_id INT DEFAULT NULL,          -- NULL = visible to all
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 10. SETTINGS
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  company_name VARCHAR(150) DEFAULT 'My Chicken Farm',
  logo VARCHAR(255) DEFAULT NULL,
  theme ENUM('light','dark') DEFAULT 'light',
  currency VARCHAR(10) DEFAULT 'LKR',
  tax_percentage DECIMAL(5,2) DEFAULT 0,
  commission_rate DECIMAL(6,2) NOT NULL DEFAULT 0.25,   -- Rs. per Kg delivered, used for the daily commission calculation
  address VARCHAR(255),
  phone VARCHAR(20),
  email VARCHAR(120),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Default settings row
INSERT INTO settings (company_name, currency) VALUES ('My Chicken Farm', 'LKR');

-- ------------------------------------------------------------
-- 11. SALARY_TRANSACTIONS
-- Log of individual advance payments and leave days taken by an
-- employee throughout the month, dated, so they can be summed
-- and pulled automatically into month-end salary processing.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS salary_transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  transaction_date DATE NOT NULL,
  type ENUM('advance','leave') NOT NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  remarks VARCHAR(255),
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Helpful indexes
-- ------------------------------------------------------------
CREATE INDEX idx_deliveries_date ON deliveries(delivery_date);
CREATE INDEX idx_deliveries_shop ON deliveries(shop_id);
CREATE INDEX idx_expenses_date ON expenses(expense_date);
CREATE INDEX idx_payments_shop ON payments(shop_id);
CREATE INDEX idx_salary_month ON salary_history(month_year);
CREATE INDEX idx_salary_transactions_emp_date ON salary_transactions(employee_id, transaction_date);

-- ------------------------------------------------------------
-- 12. MY_SHOP_ENTRIES
-- Dedicated log for the user's own shop: stock taken (kg), price,
-- and payment status. Supports multiple entries per day.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS my_shop_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entry_date DATE NOT NULL,
  chicken_type VARCHAR(80),
  weight_kg DECIMAL(10,2) NOT NULL,
  price_per_kg DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(14,2) NOT NULL,
  payment_status ENUM('paid','unpaid') NOT NULL DEFAULT 'unpaid',
  payment_method ENUM('Cash','Bank Transfer') DEFAULT NULL,
  remarks VARCHAR(255),
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE INDEX idx_my_shop_entries_date ON my_shop_entries(entry_date);
