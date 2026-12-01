const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const {
  DB_HOST = 'localhost',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'opa_customer_db'
} = process.env;

let pool = null;
let isConnected = false;

// In-memory fallback dataset in case MySQL is still being configured by the user
let memoryStore = {
  users: [],
  products: [],
  orders: [],
  order_items: []
};

// Seed product definitions for auto-initialization
const INITIAL_PRODUCTS = [
  {
    id: 1,
    name: 'Monolith Mechanical Keyboard',
    category: 'Workspace',
    price: 149.00,
    description: 'Tenkeyless minimalist keyboard with matte black CNC anodized aluminum chassis, PBT monochrome keycaps, and silent linear switches.',
    stock: 35,
    image_url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 2,
    name: 'Obsidian Wool Felt Desk Mat',
    category: 'Workspace',
    price: 38.00,
    description: 'Heavyweight 900x400mm anti-fray Australian merino wool felt mat. Designed for high tactile comfort and precision mouse tracking.',
    stock: 80,
    image_url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 3,
    name: 'Noir Wireless Studio Headphones',
    category: 'Audio',
    price: 219.00,
    description: 'Active noise-cancelling over-ear headphones with custom 40mm beryllium drivers, matte charcoal finish, and 45-hour battery life.',
    stock: 25,
    image_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 4,
    name: 'Bauhaus Minimalist Watch',
    category: 'Accessories',
    price: 185.00,
    description: 'Ultra-thin 38mm stainless steel casing, crisp white dial with monochrome tick markers, and a midnight black Milanese mesh strap.',
    stock: 40,
    image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 5,
    name: 'MagSafe Machined Aluminum Dock',
    category: 'Accessories',
    price: 54.00,
    description: 'Solid billet aluminum charging stand in deep satin black with integrated cable routing and dual-angle viewing orientation.',
    stock: 60,
    image_url: 'https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 6,
    name: 'Brutalist Concrete Pen Holder',
    category: 'Workspace',
    price: 29.00,
    description: 'Hand-cast industrial gray concrete cylinder with non-slip cork base. Perfectly accommodates five standard pens or styluses.',
    stock: 90,
    image_url: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 7,
    name: 'Carbon Fiber Precision Fountain Pen',
    category: 'Stationery',
    price: 72.00,
    description: 'Ultra-lightweight aerospace carbon fiber barrel with black PVD stainless steel medium nib and airtight screw cap.',
    stock: 45,
    image_url: 'https://images.unsplash.com/photo-1585336261026-4186644199b8?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 8,
    name: 'Archival Dot-Grid Notebook',
    category: 'Stationery',
    price: 24.00,
    description: 'A5 hardcover notebook with 192 numbered pages of 160gsm bleed-resistant acid-free paper and dual black ribbon bookmarks.',
    stock: 110,
    image_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 9,
    name: 'Matte Ceramic Pour-Over Dripper',
    category: 'Lifestyle',
    price: 36.00,
    description: 'Double-walled ceramic coffee dripper finished in rough-textured basalt glaze for optimal heat retention and extraction.',
    stock: 50,
    image_url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 10,
    name: 'Titanium EDC Key Carabiner',
    category: 'Accessories',
    price: 32.00,
    description: 'Grade 5 titanium wire-cut carabiner with integrated bottle pry bar and matte stone-washed black finish.',
    stock: 75,
    image_url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 11,
    name: 'Minimalist RFID Slim Cardholder',
    category: 'Accessories',
    price: 42.00,
    description: 'Full-grain Italian vegetable tanned leather sleeve in onyx black. Holds up to 8 cards with quick-access front thumb slot.',
    stock: 65,
    image_url: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 12,
    name: 'Heavyweight Canvas Contrast Tote',
    category: 'Lifestyle',
    price: 34.00,
    description: '16oz unbleached natural cotton canvas tote bag with reinforced dual black webbing straps and interior zippered drop pocket.',
    stock: 85,
    image_url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 13,
    name: 'Architect Balanced Arm Desk Lamp',
    category: 'Lighting',
    price: 115.00,
    description: 'Counterbalanced steel spring arm with 3000K-6000K stepless dimmable LED strip and matte black powder-coat finish.',
    stock: 30,
    image_url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 14,
    name: 'Alabaster Geometric Planter',
    category: 'Home',
    price: 28.00,
    description: 'Faceted octagonal ceramic pot in matte stark white with drainage tray. Perfect for small succulents or cacti.',
    stock: 70,
    image_url: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 15,
    name: 'Ergonomic Anodized Laptop Stand',
    category: 'Workspace',
    price: 58.00,
    description: 'Single-piece 4mm sandblasted aluminum stand providing a 15-degree elevation angle and ventilated cable passthrough.',
    stock: 55,
    image_url: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80'
  }
];

async function initializeDatabase() {
  try {
    console.log(`[DB] Attempting connection to MySQL at ${DB_HOST}:${DB_PORT} as user '${DB_USER}'...`);
    
    // Step 1: Ensure database exists
    const rootConnection = await mysql.createConnection({
      host: DB_HOST,
      port: Number(DB_PORT),
      user: DB_USER,
      password: DB_PASSWORD
    });

    await rootConnection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    await rootConnection.end();

    // Step 2: Create connection pool for the database
    pool = mysql.createPool({
      host: DB_HOST,
      port: Number(DB_PORT),
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Step 3: Create tables if not exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(191) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    await pool.query(`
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
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        total_amount DECIMAL(10, 2) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'completed',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        price_per_unit DECIMAL(10, 2) NOT NULL,
        CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    // Step 4: Seed default users if empty
    const [userRows] = await pool.query('SELECT COUNT(*) as count FROM users');
    if (userRows[0].count === 0) {
      const adminHash = await bcrypt.hash('admin123', 10);
      const userHash = await bcrypt.hash('user123', 10);

      await pool.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
        [
          'Administrator', 'admin@monochrome.com', adminHash, 'admin',
          'Jane Customer', 'user@monochrome.com', userHash, 'user'
        ]
      );
      console.log('[DB] Default seed users created: admin@monochrome.com and user@monochrome.com');
    }

    // Step 5: Seed products if empty
    const [productRows] = await pool.query('SELECT COUNT(*) as count FROM products');
    if (productRows[0].count === 0) {
      for (const p of INITIAL_PRODUCTS) {
        await pool.query(
          'INSERT INTO products (id, name, category, price, description, stock, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [p.id, p.name, p.category, p.price, p.description, p.stock, p.image_url]
        );
      }
      console.log(`[DB] Seeded ${INITIAL_PRODUCTS.length} curated products into '${DB_NAME}'.`);
    }

    isConnected = true;
    console.log(`[DB] Successfully connected and synchronized with MySQL database '${DB_NAME}'.`);
  } catch (err) {
    console.warn(`[DB WARNING] MySQL connection failed (${err.message}).`);
    console.warn(`[DB WARNING] Running in Fallback In-Memory Mode with pre-seeded users and 15 products.`);
    console.warn(`[DB TIP] To connect to your MySQL server, update credentials in .env or run schema.sql.`);
    
    // Initialize in-memory store so the app is 100% usable right away
    await setupMemoryStore();
  }
}

async function setupMemoryStore() {
  const adminHash = await bcrypt.hash('admin123', 10);
  const userHash = await bcrypt.hash('user123', 10);

  memoryStore.users = [
    {
      id: 1,
      name: 'Administrator',
      email: 'admin@monochrome.com',
      password: adminHash,
      role: 'admin',
      created_at: new Date()
    },
    {
      id: 2,
      name: 'Jane Customer',
      email: 'user@monochrome.com',
      password: userHash,
      role: 'user',
      created_at: new Date()
    }
  ];

  memoryStore.products = JSON.parse(JSON.stringify(INITIAL_PRODUCTS));
}

// Universal query wrapper supporting both active MySQL pool and fallback
async function query(sql, params = []) {
  if (isConnected && pool) {
    const [results] = await pool.query(sql, params);
    return results;
  }

  // Fallback memory engine for rapid prototyping
  const trimmed = sql.trim().toUpperCase();

  if (trimmed.startsWith('SELECT COUNT(*)')) {
    if (trimmed.includes('FROM USERS')) return [{ count: memoryStore.users.length }];
    if (trimmed.includes('FROM PRODUCTS')) return [{ count: memoryStore.products.length }];
    if (trimmed.includes('FROM ORDERS')) return [{ count: memoryStore.orders.length }];
  }

  if (trimmed.startsWith('SELECT * FROM USERS WHERE EMAIL =')) {
    const email = params[0];
    return memoryStore.users.filter(u => u.email.toLowerCase() === String(email).toLowerCase());
  }

  if (trimmed.startsWith('SELECT ID, NAME, EMAIL, ROLE, CREATED_AT FROM USERS WHERE ID =')) {
    const id = Number(params[0]);
    return memoryStore.users.filter(u => u.id === id);
  }

  if (trimmed.startsWith('SELECT ID, NAME, EMAIL, ROLE, CREATED_AT FROM USERS')) {
    return memoryStore.users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, created_at: u.created_at }));
  }

  if (trimmed.startsWith('INSERT INTO USERS')) {
    const id = memoryStore.users.length ? Math.max(...memoryStore.users.map(u => u.id)) + 1 : 1;
    const [name, email, password, role] = params;
    const newUser = { id, name, email, password, role: role || 'user', created_at: new Date() };
    memoryStore.users.push(newUser);
    return { insertId: id };
  }

  if (trimmed.startsWith('UPDATE USERS SET ROLE =')) {
    const [role, id] = params;
    const user = memoryStore.users.find(u => u.id === Number(id));
    if (user) user.role = role;
    return { affectedRows: user ? 1 : 0 };
  }

  if (trimmed.startsWith('SELECT * FROM PRODUCTS')) {
    let prods = [...memoryStore.products];
    if (params.length === 1 && trimmed.includes('WHERE ID =')) {
      return prods.filter(p => p.id === Number(params[0]));
    }
    return prods;
  }

  if (trimmed.startsWith('INSERT INTO PRODUCTS')) {
    const id = memoryStore.products.length ? Math.max(...memoryStore.products.map(p => p.id)) + 1 : 1;
    const [name, category, price, description, stock, image_url] = params;
    const newProd = { id, name, category, price: Number(price), description, stock: Number(stock), image_url, created_at: new Date() };
    memoryStore.products.push(newProd);
    return { insertId: id };
  }

  if (trimmed.startsWith('UPDATE PRODUCTS SET')) {
    const [name, category, price, description, stock, image_url, id] = params;
    const p = memoryStore.products.find(x => x.id === Number(id));
    if (p) {
      p.name = name;
      p.category = category;
      p.price = Number(price);
      p.description = description;
      p.stock = Number(stock);
      p.image_url = image_url;
      return { affectedRows: 1 };
    }
    return { affectedRows: 0 };
  }

  if (trimmed.startsWith('DELETE FROM PRODUCTS WHERE ID =')) {
    const id = Number(params[0]);
    const prevLen = memoryStore.products.length;
    memoryStore.products = memoryStore.products.filter(p => p.id !== id);
    return { affectedRows: prevLen - memoryStore.products.length };
  }

  if (trimmed.startsWith('INSERT INTO ORDERS')) {
    const id = memoryStore.orders.length ? Math.max(...memoryStore.orders.map(o => o.id)) + 1 : 1;
    const [user_id, total_amount, status] = params;
    const order = { id, user_id: Number(user_id), total_amount: Number(total_amount), status: status || 'completed', created_at: new Date() };
    memoryStore.orders.push(order);
    return { insertId: id };
  }

  if (trimmed.startsWith('SELECT O.*, U.NAME AS USER_NAME')) {
    return memoryStore.orders.map(o => {
      const u = memoryStore.users.find(x => x.id === o.user_id);
      return { ...o, user_name: u ? u.name : 'Unknown User' };
    });
  }

  if (trimmed.startsWith('SELECT * FROM ORDERS WHERE USER_ID =')) {
    return memoryStore.orders.filter(o => o.user_id === Number(params[0]));
  }

  return [];
}

module.exports = {
  initializeDatabase,
  query,
  isLiveMySQL: () => isConnected
};
