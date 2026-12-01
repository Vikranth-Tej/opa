const express = require('express');
const { query } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/orders - Create a new order (Checkout)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { items, totalAmount } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item.' });
    }

    const calculatedTotal = totalAmount ? Number(totalAmount) : items.reduce((acc, it) => acc + (it.price * it.quantity), 0);

    // Insert order record
    const orderResult = await query(
      'INSERT INTO orders (user_id, total_amount, status) VALUES (?, ?, ?)',
      [req.user.id, calculatedTotal, 'completed']
    );

    const orderId = orderResult.insertId;

    // Insert order items
    for (const item of items) {
      await query(
        'INSERT INTO order_items (order_id, product_id, quantity, price_per_unit) VALUES (?, ?, ?, ?)',
        [orderId, item.id || item.productId, item.quantity || 1, item.price]
      );
    }

    res.status(201).json({
      message: 'Order placed successfully',
      orderId,
      totalAmount: calculatedTotal,
      itemCount: items.length
    });
  } catch (err) {
    console.error('Order checkout error:', err);
    res.status(500).json({ error: 'Failed to process order.' });
  }
});

// GET /api/orders - Get orders (Admin sees all; user sees their own)
router.get('/', authenticateToken, async (req, res) => {
  try {
    let orders;
    if (req.user.role === 'admin') {
      orders = await query(`
        SELECT o.id, o.user_id, o.total_amount, o.status, o.created_at, u.name as user_name, u.email as user_email
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC
      `);
    } else {
      orders = await query(
        'SELECT id, user_id, total_amount, status, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC',
        [req.user.id]
      );
    }

    res.json({ count: orders.length, orders });
  } catch (err) {
    console.error('Fetch orders error:', err);
    res.status(500).json({ error: 'Failed to retrieve orders.' });
  }
});

module.exports = router;
