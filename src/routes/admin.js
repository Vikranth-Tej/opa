const express = require('express');
const { query } = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Apply admin guard to all routes in this file
router.use(authenticateToken, requireRole('admin'));

// GET /api/admin/stats - High-level metrics for admin dashboard
router.get('/stats', async (req, res) => {
  try {
    const users = await query('SELECT id, role FROM users');
    const products = await query('SELECT id, price, stock FROM products');
    const orders = await query('SELECT id, total_amount FROM orders');

    const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    const totalStock = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const adminCount = users.filter(u => u.role === 'admin').length;
    const customerCount = users.filter(u => u.role === 'user').length;

    res.json({
      totalUsers: users.length,
      adminCount,
      customerCount,
      totalProducts: products.length,
      totalInventoryUnits: totalStock,
      totalOrders: orders.length,
      totalRevenue: totalRevenue.toFixed(2)
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Failed to retrieve metrics' });
  }
});

// GET /api/admin/users - List all users
router.get('/users', async (req, res) => {
  try {
    const users = await query('SELECT id, name, email, role, created_at FROM users ORDER BY id ASC');
    res.json({ count: users.length, users });
  } catch (err) {
    console.error('Fetch users error:', err);
    res.status(500).json({ error: 'Failed to retrieve user list' });
  }
});

// PATCH /api/admin/users/:id/role - Update user role (promote/demote)
router.patch('/users/:id/role', async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!role || !['admin', 'user'].includes(role)) {
      return res.status(400).json({ error: "Role must be either 'admin' or 'user'." });
    }

    // Prevent admin from removing their own admin status accidentally
    if (Number(id) === req.user.id && role !== 'admin') {
      return res.status(400).json({ error: 'Cannot demote your own active administrator account.' });
    }

    const result = await query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: `User #${id} role successfully updated to '${role}'.` });
  } catch (err) {
    console.error('Update user role error:', err);
    res.status(500).json({ error: 'Failed to update user role' });
  }
});

module.exports = router;
