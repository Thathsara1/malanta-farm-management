-- ============================================================
-- Migration: Link employees to shops + support multiple custom
-- salary deductions.
-- Run this ONCE against your existing ChickenFarmDB database:
--   mysql -u root -p ChickenFarmDB < server/database/migration_001.sql
-- ============================================================

USE ChickenFarmDB;

-- Allow a shop to optionally belong to an employee
-- (for cases where an employee is also a customer/shop owner buying from the farm)
ALTER TABLE shops
  ADD COLUMN employee_id INT NULL AFTER id,
  ADD CONSTRAINT fk_shops_employee FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;

-- Store a JSON breakdown of any extra custom salary deductions
-- (the `other_deduction` column keeps the combined total for calculations;
--  this column keeps the itemized list for reference/printing)
ALTER TABLE salary_history
  ADD COLUMN other_deduction_details TEXT NULL AFTER other_deduction;
