USE etco_dashboard;

-- 1) Categories (pehle ye, kyunke products inhe refer karte hain)
INSERT INTO categories (id, name, slug, description) VALUES
(1, 'Lighting', 'lighting', 'Stage and event lights'),
(2, 'Staging', 'staging', 'Trusses and stage structures'),
(3, 'Audio', 'audio', 'Sound systems and speakers'),
(4, 'Displays', 'displays', 'LED screens and video walls');

-- 2) Products
INSERT INTO products (id, category_id, name, sku, description, price, stock, status) VALUES
(1, 1, 'LED Moving Head Light', 'LGT-001', 'Moving head stage light', 450.00, 40, 'active'),
(2, 2, 'Stage Truss', 'STG-001', 'Aluminium truss section', 300.00, 80, 'active'),
(3, 3, 'Sound System', 'AUD-001', 'Full event sound system', 900.00, 15, 'active'),
(4, 4, 'LED Screen', 'DSP-001', 'Indoor LED screen panel', 1200.00, 10, 'active');

-- 3) Orders (alag alag mahine, taake chart mein farq nazar aaye)
INSERT INTO orders (id, user_id, customer_name, order_number, status, subtotal, total, created_at) VALUES
(1, NULL, 'Ahmed Khan',   'ORD-1001', 'pending',    1200.00, 1200.00, '2026-12-10 10:00:00'),
(2, NULL, 'Sara Ali',     'ORD-1002', 'delivered',   900.00,  900.00, '2026-12-09 14:30:00'),
(3, NULL, 'Usman Tariq',  'ORD-1003', 'processing', 1650.00, 1650.00, '2026-12-09 09:15:00'),
(4, NULL, 'Fatima Noor',  'ORD-1004', 'shipped',     600.00,  600.00, '2026-12-08 16:45:00'),
(5, NULL, 'Hassan Raza',  'ORD-1005', 'delivered',  1200.00, 1200.00, '2026-12-07 11:20:00'),
(6, NULL, 'Bilal Ahmed',  'ORD-1006', 'delivered',  2400.00, 2400.00, '2026-11-15 13:00:00'),
(7, NULL, 'Ayesha Malik', 'ORD-1007', 'delivered',  1800.00, 1800.00, '2026-10-20 12:10:00'),
(8, NULL, 'Zain Abbas',   'ORD-1008', 'delivered',  1800.00, 1800.00, '2026-09-12 15:30:00'),
(9, NULL, 'Hina Shah',    'ORD-1009', 'cancelled',   900.00,  900.00, '2026-08-05 10:40:00');

-- 4) Order items (line_total = quantity x unit_price)
INSERT INTO order_items (order_id, product_id, quantity, unit_price, line_total) VALUES
(1, 1, 2,  450.00,  900.00),
(1, 2, 1,  300.00,  300.00),
(2, 3, 1,  900.00,  900.00),
(3, 4, 1, 1200.00, 1200.00),
(3, 1, 1,  450.00,  450.00),
(4, 2, 2,  300.00,  600.00),
(5, 3, 1,  900.00,  900.00),
(5, 2, 1,  300.00,  300.00),
(6, 4, 2, 1200.00, 2400.00),
(7, 3, 2,  900.00, 1800.00),
(8, 1, 4,  450.00, 1800.00),
(9, 2, 3,  300.00,  900.00);