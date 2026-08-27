-- ============================================================
-- Migration 004: Commission rate (configurable) + Helper Payment
-- expense category + per-invoice payment recording support.
--
-- Run against your existing database:
--   mysql -u root -p ChickenFarmDB < server/database/migration_004.sql
-- ============================================================

USE ChickenFarmDB;

-- Configurable commission rate (Rs. per Kg delivered), used to compute
-- the daily commission bar on the Deliveries page. Defaults to the
-- current rate of 0.25 but can be changed any time from that page.
ALTER TABLE settings
  ADD COLUMN commission_rate DECIMAL(6,2) NOT NULL DEFAULT 0.25 AFTER tax_percentage;

-- Add "Helper Payment" as its own expense category (for the person who
-- goes along on deliveries), separate from the general "Labour" category.
ALTER TABLE expenses
  MODIFY COLUMN category ENUM('Fuel','Vehicle Maintenance','Electricity','Water','Food','Medicine','Labour','Helper Payment','Miscellaneous') NOT NULL;
