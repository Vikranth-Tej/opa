-- ============================================================
-- OPA Customer Database Schema (opa_customer_db)
-- Designed for Black & White Minimalist E-Commerce Platform
-- Stack: Next.js + FastAPI + MySQL
-- ============================================================

CREATE DATABASE IF NOT EXISTS opa_customer_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE opa_customer_db;

-- ------------------------------------------------------------
-- Table: users
-- Supports both 'admin' and 'user' roles
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(191) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: products
-- Stores 10-15+ curated minimalist monochrome products
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(80) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    description TEXT NOT NULL,
    stock INT NOT NULL DEFAULT 50,
    image_url VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: orders
-- Stores purchase orders made by registered users
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'completed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: order_items
-- Individual line items in an order
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    price_per_unit DECIMAL(10, 2) NOT NULL,
    CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- SEED DATA
-- Default Passwords:
--   admin@monochrome.com -> admin123
--   user@monochrome.com  -> user123
-- ============================================================

INSERT INTO users (id, name, email, password_hash, role) VALUES
(1, 'Administrator', 'admin@monochrome.com', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'admin'),
(2, 'Jane Customer', 'user@monochrome.com', '$2b$10$7R6v74uJj2j6l8Qn4B7g2.6qD0.g24B27Mv27kG8u8x8n6f5m9GgO', 'user')
ON DUPLICATE KEY UPDATE id=id;

-- ------------------------------------------------------------
-- SEED: 15 Minimalist Black & White Products
-- ------------------------------------------------------------
INSERT INTO products (id, name, category, price, description, stock, image_url) VALUES
(1, 'Monolith Mechanical Keyboard', 'Workspace', 149.00, 'Tenkeyless minimalist keyboard with matte black CNC anodized aluminum chassis, PBT monochrome keycaps, and silent linear switches.', 35, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80'),
(2, 'Obsidian Wool Felt Desk Mat', 'Workspace', 38.00, 'Heavyweight 900x400mm anti-fray Australian merino wool felt mat. Designed for high tactile comfort and precision mouse tracking.', 80, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80'),
(3, 'Noir Wireless Studio Headphones', 'Audio', 219.00, 'Active noise-cancelling over-ear headphones with custom 40mm beryllium drivers, matte charcoal finish, and 45-hour battery life.', 25, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80'),
(4, 'Bauhaus Minimalist Watch', 'Accessories', 185.00, 'Ultra-thin 38mm stainless steel casing, crisp white dial with monochrome tick markers, and a midnight black Milanese mesh strap.', 40, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'),
(5, 'MagSafe Machined Aluminum Dock', 'Accessories', 54.00, 'Solid billet aluminum charging stand in deep satin black with integrated cable routing and dual-angle viewing orientation.', 60, 'https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=800&q=80'),
(6, 'Brutalist Concrete Pen Holder', 'Workspace', 29.00, 'Hand-cast industrial gray concrete cylinder with non-slip cork base. Perfectly accommodates five standard pens or styluses.', 90, 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&q=80'),
(7, 'Carbon Fiber Precision Fountain Pen', 'Stationery', 72.00, 'Ultra-lightweight aerospace carbon fiber barrel with black PVD stainless steel medium nib and airtight screw cap.', 45, 'https://images.unsplash.com/photo-1585336261026-4186644199b8?auto=format&fit=crop&w=800&q=80'),
(8, 'Archival Dot-Grid Notebook', 'Stationery', 24.00, 'A5 hardcover notebook with 192 numbered pages of 160gsm bleed-resistant acid-free paper and dual black ribbon bookmarks.', 110, 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80'),
(9, 'Matte Ceramic Pour-Over Dripper', 'Lifestyle', 36.00, 'Double-walled ceramic coffee dripper finished in rough-textured basalt glaze for optimal heat retention and extraction.', 50, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80'),
(10, 'Titanium EDC Key Carabiner', 'Accessories', 32.00, 'Grade 5 titanium wire-cut carabiner with integrated bottle pry bar and matte stone-washed black finish.', 75, 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80'),
(11, 'Minimalist RFID Slim Cardholder', 'Accessories', 42.00, 'Full-grain Italian vegetable tanned leather sleeve in onyx black. Holds up to 8 cards with quick-access front thumb slot.', 65, 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80'),
(12, 'Heavyweight Canvas Contrast Tote', 'Lifestyle', 34.00, '16oz unbleached natural cotton canvas tote bag with reinforced dual black webbing straps and interior zippered drop pocket.', 85, 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80'),
(13, 'Architect Balanced Arm Desk Lamp', 'Lighting', 115.00, 'Counterbalanced steel spring arm with 3000K-6000K stepless dimmable LED strip and matte black powder-coat finish.', 30, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80'),
(14, 'Alabaster Geometric Planter', 'Home', 28.00, 'Faceted octagonal ceramic pot in matte stark white with drainage tray. Perfect for small succulents or cacti.', 70, 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=80'),
(15, 'Ergonomic Anodized Laptop Stand', 'Workspace', 58.00, 'Single-piece 4mm sandblasted aluminum stand providing a 15-degree elevation angle and ventilated cable passthrough.', 55, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80')
ON DUPLICATE KEY UPDATE name=VALUES(name), price=VALUES(price), description=VALUES(description);
