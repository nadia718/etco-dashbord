-- Migration 001: performance indexes and the login rate-limit table
-- Run ONCE on the existing database (select etco_dashboard first).
-- If MySQL says "Duplicate key name", that index already exists: it is safe to skip that line.

USE etco_dashboard;

-- Used by the login rate limit (5 wrong tries in 15 minutes for the same email + IP)
CREATE TABLE IF NOT EXISTS login_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(160) NOT NULL,
  ip_address VARCHAR(45) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login_attempts_lookup (email, ip_address, created_at)
);

-- Orders are filtered by status and by date on the Orders page and in the reports
ALTER TABLE orders
  ADD INDEX idx_orders_status (status),
  ADD INDEX idx_orders_created_at (created_at);

-- Products are filtered by status (category_id already has an index from its foreign key)
ALTER TABLE products
  ADD INDEX idx_products_status (status);

-- The activity page sorts by date and filters by the kind of record
ALTER TABLE activity_logs
  ADD INDEX idx_activity_created_at (created_at),
  ADD INDEX idx_activity_entity (entity_type, entity_id);