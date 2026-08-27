-- ============================================================
-- Migration 003: "My Shop" tracking
-- A dedicated log for your own shop — how much stock (kg) you
-- took there, at what price, and whether it's been paid for yet
-- (supports multiple entries per day, e.g. taking more stock
-- again later the same day).
--
-- Run against your existing database:
--   mysql -u root -p ChickenFarmDB < server/database/migration_003.sql
-- ============================================================

USE ChickenFarmDB;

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
