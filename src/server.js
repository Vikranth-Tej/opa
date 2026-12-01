const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { initializeDatabase } = require('./db');
const authRoutes = require('./routes/auth');
const productsRoutes = require('./routes/products');
const ordersRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend assets from public/
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/admin', adminRoutes);

// Database Health & Diagnostic endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    theme: 'BLACK_AND_WHITE',
    timestamp: new Date().toISOString()
  });
});

// Fallback to index.html for root or client navigation
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server after DB initialization
async function startServer() {
  await initializeDatabase();

  app.listen(PORT, () => {
    console.log(`\n========================================================`);
    console.log(`  MONOCHROME STORE (BLACK & WHITE) IS RUNNING`);
    console.log(`  Local URL:        http://localhost:${PORT}`);
    console.log(`  Storefront:       http://localhost:${PORT}/index.html`);
    console.log(`  Login Page:       http://localhost:${PORT}/login.html`);
    console.log(`  Signup Page:      http://localhost:${PORT}/signup.html`);
    console.log(`  Admin Dashboard:  http://localhost:${PORT}/admin.html`);
    console.log(`========================================================\n`);
  });
}

startServer();
