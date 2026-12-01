const express = require('express');
const { query } = require('../db');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/products - List all products with search & category filtering
router.get('/', async (req, res) => {
  try {
    const { category, search, sort } = req.query;
    let products = await query('SELECT * FROM products ORDER BY id ASC');

    // Filter by category
    if (category && category !== 'All') {
      products = products.filter(p => p.category.toLowerCase() === category.toLowerCase());
    }

    // Filter by search query
    if (search && search.trim() !== '') {
      const q = search.trim().toLowerCase();
      products = products.filter(p => 
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    }

    // Sort order
    if (sort === 'price_asc') {
      products.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === 'price_desc') {
      products.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sort === 'name_asc') {
      products.sort((a, b) => a.name.localeCompare(b.name));
    }

    res.json({ count: products.length, products });
  } catch (err) {
    console.error('Fetch products error:', err);
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

// GET /api/products/categories - Distinct categories
router.get('/categories', async (req, res) => {
  try {
    const products = await query('SELECT category FROM products');
    const categories = ['All', ...new Set(products.map(p => p.category))];
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// GET /api/products/:id - Single product details
router.get('/:id', async (req, res) => {
  try {
    const rows = await query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product details' });
  }
});

// POST /api/products - Admin Only: Create new product
router.post('/', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { name, category, price, description, stock = 50, image_url } = req.body;

    if (!name || !category || price === undefined || !description) {
      return res.status(400).json({ error: 'Name, category, price, and description are required.' });
    }

    const defaultImg = 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80';
    const finalImg = image_url && image_url.trim() ? image_url.trim() : defaultImg;

    const result = await query(
      'INSERT INTO products (name, category, price, description, stock, image_url) VALUES (?, ?, ?, ?, ?, ?)',
      [name.trim(), category.trim(), Number(price), description.trim(), Number(stock), finalImg]
    );

    res.status(201).json({
      message: 'Product created successfully',
      productId: result.insertId
    });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /api/products/:id - Admin Only: Update product
router.put('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { name, category, price, description, stock, image_url } = req.body;
    const { id } = req.params;

    const existing = await query('SELECT * FROM products WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const current = existing[0];
    const updatedName = name !== undefined ? name : current.name;
    const updatedCategory = category !== undefined ? category : current.category;
    const updatedPrice = price !== undefined ? Number(price) : current.price;
    const updatedDesc = description !== undefined ? description : current.description;
    const updatedStock = stock !== undefined ? Number(stock) : current.stock;
    const updatedImg = image_url !== undefined ? image_url : current.image_url;

    await query(
      'UPDATE products SET name = ?, category = ?, price = ?, description = ?, stock = ?, image_url = ? WHERE id = ?',
      [updatedName, updatedCategory, updatedPrice, updatedDesc, updatedStock, updatedImg, id]
    );

    res.json({ message: 'Product updated successfully' });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/products/:id - Admin Only: Delete product
router.delete('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const result = await query('DELETE FROM products WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product removed from catalog' });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
