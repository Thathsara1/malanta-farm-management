-- ============================================================
-- Sample / Seed Data for ChickenFarmDB
-- Run this AFTER schema.sql
-- Default admin login -> username: admin | password: Admin@123
-- (password below is a bcrypt hash of "Admin@123")
-- ============================================================

USE ChickenFarmDB;

INSERT INTO users (full_name, username, email, password, role) VALUES
('System Administrator', 'admin', 'admin@chickenfarm.lk',
 '$2b$10$V0jXk1Zt2N2u2u9Z8p9r9OQ2m0m1s1s1s1s1s1s1s1s1s1s1s1s1s', 'admin');
-- NOTE: Replace the hash above by running: node server/utils/generateHash.js
-- (included in this project) to generate a real bcrypt hash for your chosen password.

INSERT INTO shops (shop_code, shop_name, owner_name, address, phone, email, credit_limit, current_balance) VALUES
('SHOP001', 'Kandy Fresh Meat Mart', 'W. Perera', 'Kandy Road, Kandy', '0812234455', 'kandyfresh@example.com', 50000, 0),
('SHOP002', 'Galle Poultry Center', 'S. Fernando', 'Main Street, Galle', '0912233445', 'galepoultry@example.com', 30000, 0),
('SHOP003', 'Colombo Super Chicken', 'N. Silva', 'Kollupitiya, Colombo', '0112233445', 'csc@example.com', 75000, 0);

INSERT INTO employees (employee_code, full_name, nic, phone, address, job_position, basic_salary, salary_date, status) VALUES
('EMP001', 'Kamal Perera', '199012345V', '0771234567', 'Kurunegala', 'Farm Supervisor', 45000, 5, 'active'),
('EMP002', 'Nimal Silva', '199223456V', '0772345678', 'Kegalle', 'Delivery Driver', 35000, 5, 'active'),
('EMP003', 'Sunil Fernando', '198834567V', '0773456789', 'Kurunegala', 'Farm Worker', 28000, 5, 'active');

INSERT INTO deliveries (invoice_number, shop_id, delivery_date, payment_method, grand_total, paid_amount, balance, remarks, created_by) VALUES
('INV-0001', 1, CURDATE(), 'Cash', 25000.00, 25000.00, 0.00, 'Regular weekly order', 1),
('INV-0002', 2, CURDATE(), 'Credit', 18000.00, 10000.00, 8000.00, 'Partial payment', 1);

INSERT INTO delivery_items (delivery_id, chicken_type, weight_kg, price_per_kg, subtotal) VALUES
(1, 'Broiler', 100.00, 250.00, 25000.00),
(2, 'Layer', 60.00, 300.00, 18000.00);

INSERT INTO expenses (expense_date, category, description, amount, paid_to, created_by) VALUES
(CURDATE(), 'Fuel', 'Delivery van fuel', 5000.00, 'Ceypetco Fuel Station', 1),
(CURDATE(), 'Medicine', 'Poultry vaccines', 8500.00, 'VetCare Pharmacy', 1);

INSERT INTO payments (shop_id, delivery_id, payment_date, amount, method, created_by) VALUES
(2, 2, CURDATE(), 10000.00, 'Cash', 1);

-- Update shop balances based on the sample deliveries above
UPDATE shops SET current_balance = 0 WHERE id = 1;
UPDATE shops SET current_balance = 8000.00 WHERE id = 2;
