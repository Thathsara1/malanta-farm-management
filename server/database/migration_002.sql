-- ============================================================
-- Migration 002: Salary Advance & Leave Transaction Log
-- Lets you record individual advance payments and leave days
-- for an employee throughout the month (with dates), which then
-- get automatically summed and pulled into the month-end salary
-- processing form.
--
-- Run this against your existing database:
--   mysql -u root -p ChickenFarmDB < server/database/migration_002.sql
-- ============================================================

USE ChickenFarmDB;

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

CREATE INDEX idx_salary_transactions_emp_date ON salary_transactions(employee_id, transaction_date);
