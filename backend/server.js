const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const { Parser } = require('json2csv');


const pool = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'inventory-saas-secret-key-2024';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Middleware
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Auth Middleware
const authenticateToken = async (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// Helper function to generate receipt number
const generateReceiptNumber = async (shopId) => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const countResult = await pool.query(
    'SELECT COUNT(*) FROM sales WHERE shop_id = $1 AND DATE(created_at) = CURRENT_DATE',
    [shopId]
  );
  
  const count = parseInt(countResult.rows[0].count) + 1;
  return `RCP-${year}${month}${day}-${String(count).padStart(4, '0')}`;
};

// Helper function to log audit
const logAudit = async (shopId, userId, action, entityType, entityId, details) => {
  try {
    await pool.query(
      `INSERT INTO audit_logs (shop_id, user_id, action, entity_type, entity_id, details) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [shopId, userId, action, entityType, entityId, JSON.stringify(details)]
    );
  } catch (error) {
    console.error('Audit log error:', error);
  }
};

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { email, password, name, shopName } = req.body;

    const existingUser = await client.query('SELECT * FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const userId = uuidv4();
    const hashedPassword = await bcrypt.hash(password, 10);
    const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`;

    await client.query(
      'INSERT INTO users (id, email, password, name, role, avatar_url) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, email, hashedPassword, name, 'OWNER', avatarUrl]
    );

    let shop = null;
    if (shopName) {
      const shopId = uuidv4();
      const newShop = await client.query(
        'INSERT INTO shops (id, name, owner_id) VALUES ($1, $2, $3) RETURNING *',
        [shopId, shopName, userId]
      );
      shop = newShop.rows[0];

      await client.query(
        'INSERT INTO shop_members (id, shop_id, user_id, role) VALUES ($1, $2, $3, $4)',
        [uuidv4(), shopId, userId, 'OWNER']
      );

      await client.query(
        'INSERT INTO categories (id, shop_id, name) VALUES ($1, $2, $3)',
        [uuidv4(), shopId, 'General']
      );
    }

    await client.query('COMMIT');

    const token = jwt.sign({ userId, shopId: shop?.id }, JWT_SECRET, { expiresIn: '7d' });
    
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ 
      user: { id: userId, email, name, role: 'OWNER', avatar_url: avatarUrl },
      shop
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  } finally {
    client.release();
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = userResult.rows[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const shopMemberResult = await pool.query(
      `SELECT sm.*, s.name as shop_name, s.address, s.phone 
       FROM shop_members sm 
       JOIN shops s ON sm.shop_id = s.id 
       WHERE sm.user_id = $1`,
      [user.id]
    );

    const shops = shopMemberResult.rows;
    const currentShop = shops[0];

    const token = jwt.sign({ 
      userId: user.id, 
      shopId: currentShop?.shop_id 
    }, JWT_SECRET, { expiresIn: '7d' });
    
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    res.json({ 
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar_url: user.avatar_url,
        role: currentShop?.role
      },
      shops,
      currentShop
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully' });
});

// Get current user
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const userResult = await pool.query(
      'SELECT id, email, name, avatar_url FROM users WHERE id = $1',
      [req.user.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const shopMemberResult = await pool.query(
      `SELECT sm.*, s.name as shop_name, s.address, s.phone 
       FROM shop_members sm 
       JOIN shops s ON sm.shop_id = s.id 
       WHERE sm.user_id = $1`,
      [req.user.userId]
    );

    const shops = shopMemberResult.rows;
    const currentShop = shops.find(s => s.shop_id === req.user.shopId) || shops[0];

    res.json({ 
      user: {
        ...userResult.rows[0],
        role: currentShop?.role
      },
      shops,
      currentShop: currentShop || null
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// ==================== SHOPS ROUTES ====================

// Get all shops for user
app.get('/api/shops', authenticateToken, async (req, res) => {
  try {
    const shopsResult = await pool.query(
      `SELECT s.*, sm.role, u.name as owner_name
       FROM shops s
       JOIN shop_members sm ON s.id = sm.shop_id
       JOIN users u ON s.owner_id = u.id
       WHERE sm.user_id = $1`,
      [req.user.userId]
    );
    res.json(shopsResult.rows);
  } catch (error) {
    console.error('Get shops error:', error);
    res.status(500).json({ error: 'Failed to get shops' });
  }
});

// Create shop
app.post('/api/shops', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { name, address, phone, email } = req.body;
    const shopId = uuidv4();

    const newShop = await client.query(
      'INSERT INTO shops (id, name, address, phone, email, owner_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [shopId, name, address, phone, email, req.user.userId]
    );

    await client.query(
      'INSERT INTO shop_members (id, shop_id, user_id, role) VALUES ($1, $2, $3, $4)',
      [uuidv4(), shopId, req.user.userId, 'OWNER']
    );

    await client.query(
      'INSERT INTO categories (id, shop_id, name) VALUES ($1, $2, $3)',
      [uuidv4(), shopId, 'General']
    );

    await client.query('COMMIT');

    await logAudit(shopId, req.user.userId, 'CREATE_SHOP', 'shop', shopId, { name });
    
    res.status(201).json(newShop.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create shop error:', error);
    res.status(500).json({ error: 'Failed to create shop' });
  } finally {
    client.release();
  }
});

// Switch current shop
app.post('/api/shops/:id/switch', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const memberResult = await pool.query(
      'SELECT sm.*, s.name as shop_name FROM shop_members sm JOIN shops s ON sm.shop_id = s.id WHERE sm.shop_id = $1 AND sm.user_id = $2',
      [id, req.user.userId]
    );

    if (memberResult.rows.length === 0) {
      return res.status(403).json({ error: 'Not a member of this shop' });
    }

    const token = jwt.sign({ userId: req.user.userId, shopId: id }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    
    res.json({ shop: memberResult.rows[0] });
  } catch (error) {
    console.error('Switch shop error:', error);
    res.status(500).json({ error: 'Failed to switch shop' });
  }
});

// Get shop staff members
app.get('/api/shops/:id/staff', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user is owner or member of the shop
    const memberCheck = await pool.query(
      'SELECT * FROM shop_members WHERE shop_id = $1 AND user_id = $2',
      [id, req.user.userId]
    );

    if (memberCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Not authorized to view this shop' });
    }

    const staffResult = await pool.query(
      `SELECT sm.user_id, sm.role, sm.joined_at, u.name, u.email, u.avatar_url
       FROM shop_members sm
       JOIN users u ON sm.user_id = u.id
       WHERE sm.shop_id = $1
       ORDER BY sm.role, u.name`,
      [id]
    );

    res.json(staffResult.rows);
  } catch (error) {
    console.error('Get staff error:', error);
    res.status(500).json({ error: 'Failed to get staff members' });
  }
});

// Add staff member to shop
app.post('/api/shops/:id/staff', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { email, role = 'STAFF' } = req.body;

    // Check if user is owner
    const ownerCheck = await pool.query(
      'SELECT * FROM shop_members WHERE shop_id = $1 AND user_id = $2 AND role = $3',
      [id, req.user.userId, 'OWNER']
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Only shop owner can add staff' });
    }

    // Find user by email
    const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found with this email' });
    }

    const userToAdd = userResult.rows[0];

    // Check if already a member
    const existingCheck = await pool.query(
      'SELECT * FROM shop_members WHERE shop_id = $1 AND user_id = $2',
      [id, userToAdd.id]
    );

    if (existingCheck.rows.length > 0) {
      return res.status(400).json({ error: 'User is already a member of this shop' });
    }

    // Add staff member
    await pool.query(
      'INSERT INTO shop_members (id, shop_id, user_id, role) VALUES ($1, $2, $3, $4)',
      [uuidv4(), id, userToAdd.id, role]
    );

    await logAudit(id, req.user.userId, 'ADD_STAFF', 'shop_member', userToAdd.id, { email, role });

    res.status(201).json({ message: 'Staff member added successfully', user: userToAdd });
  } catch (error) {
    console.error('Add staff error:', error);
    res.status(500).json({ error: 'Failed to add staff member' });
  }
});

// Remove staff member from shop
app.delete('/api/shops/:id/staff/:userId', authenticateToken, async (req, res) => {
  try {
    const { id, userId } = req.params;

    // Check if user is owner
    const ownerCheck = await pool.query(
      'SELECT * FROM shop_members WHERE shop_id = $1 AND user_id = $2 AND role = $3',
      [id, req.user.userId, 'OWNER']
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Only shop owner can remove staff' });
    }

    // Cannot remove owner
    const targetCheck = await pool.query(
      'SELECT * FROM shop_members WHERE shop_id = $1 AND user_id = $2',
      [id, userId]
    );

    if (targetCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Staff member not found' });
    }

    if (targetCheck.rows[0].role === 'OWNER') {
      return res.status(400).json({ error: 'Cannot remove shop owner' });
    }

    await pool.query(
      'DELETE FROM shop_members WHERE shop_id = $1 AND user_id = $2',
      [id, userId]
    );

    await logAudit(id, req.user.userId, 'REMOVE_STAFF', 'shop_member', userId, {});

    res.json({ message: 'Staff member removed successfully' });
  } catch (error) {
    console.error('Remove staff error:', error);
    res.status(500).json({ error: 'Failed to remove staff member' });
  }
});


// ==================== CATEGORIES ROUTES ====================

// Get categories
app.get('/api/categories', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];
    const categoriesResult = await pool.query(
      'SELECT * FROM categories WHERE shop_id = $1 ORDER BY name',
      [shopId]
    );
    res.json(categoriesResult.rows);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to get categories' });
  }
});

// Create category
app.post('/api/categories', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];
    const { name, description } = req.body;
    const categoryId = uuidv4();

    const newCategory = await pool.query(
      'INSERT INTO categories (id, shop_id, name, description) VALUES ($1, $2, $3, $4) RETURNING *',
      [categoryId, shopId, name, description]
    );

    await logAudit(shopId, req.user.userId, 'CREATE_CATEGORY', 'category', categoryId, { name });

    res.status(201).json(newCategory.rows[0]);
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// ==================== SUPPLIERS ROUTES ====================

// Get suppliers
app.get('/api/suppliers', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];
    const suppliersResult = await pool.query(
      'SELECT * FROM suppliers WHERE shop_id = $1 ORDER BY name',
      [shopId]
    );
    res.json(suppliersResult.rows);
  } catch (error) {
    console.error('Get suppliers error:', error);
    res.status(500).json({ error: 'Failed to get suppliers' });
  }
});

// Create supplier
app.post('/api/suppliers', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];
    const { name, contact_person, email, phone, address } = req.body;
    const supplierId = uuidv4();

    const newSupplier = await pool.query(
      'INSERT INTO suppliers (id, shop_id, name, contact_person, email, phone, address) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [supplierId, shopId, name, contact_person, email, phone, address]
    );

    await logAudit(shopId, req.user.userId, 'CREATE_SUPPLIER', 'supplier', supplierId, { name });

    res.status(201).json(newSupplier.rows[0]);
  } catch (error) {
    console.error('Create supplier error:', error);
    res.status(500).json({ error: 'Failed to create supplier' });
  }
});

// ==================== PRODUCTS ROUTES ====================

// Get products
app.get('/api/products', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];
    const { search, category, lowStock } = req.query;

    let query = `
      SELECT p.*, c.name as category_name, s.name as supplier_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.shop_id = $1
    `;
    const params = [shopId];

    if (search) {
      query += ` AND (p.name ILIKE $2 OR p.sku ILIKE $2 OR p.barcode ILIKE $2)`;
      params.push(`%${search}%`);
    }

    if (category) {
      query += ` AND p.category_id = $${params.length + 1}`;
      params.push(category);
    }

    if (lowStock === 'true') {
      query += ` AND p.stock_quantity <= p.low_stock_threshold`;
    }

    query += ' ORDER BY p.name';

    const productsResult = await pool.query(query, params);
    res.json(productsResult.rows);
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: 'Failed to get products' });
  }
});

// Create product
app.post('/api/products', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const shopId = req.headers['x-shop-id'];
    const { name, sku, barcode, description, category_id, supplier_id, cost_price, selling_price, stock_quantity, low_stock_threshold } = req.body;
    
    const productId = uuidv4();
    const finalSku = sku || `SKU-${Date.now()}`;
    const finalBarcode = barcode || `BC${Date.now()}`;

    const newProduct = await client.query(
      `INSERT INTO products (id, shop_id, name, sku, barcode, description, category_id, supplier_id, cost_price, selling_price, stock_quantity, low_stock_threshold) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [productId, shopId, name, finalSku, finalBarcode, description, category_id, supplier_id, cost_price || 0, selling_price, stock_quantity || 0, low_stock_threshold || 10]
    );

    if (stock_quantity > 0) {
      await client.query(
        `INSERT INTO inventory_adjustments (shop_id, product_id, adjustment_type, quantity_change, previous_quantity, new_quantity, reason, adjusted_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [shopId, productId, 'INITIAL', stock_quantity, 0, stock_quantity, 'Initial stock', req.user.userId]
      );
    }

    await client.query('COMMIT');

    await logAudit(shopId, req.user.userId, 'CREATE_PRODUCT', 'product', productId, { name, sku: finalSku });

    res.status(201).json(newProduct.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Failed to create product' });
  } finally {
    client.release();
  }
});

// Update product
app.put('/api/products/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, sku, barcode, description, category_id, supplier_id, cost_price, selling_price, low_stock_threshold, is_active } = req.body;

    const updatedProduct = await pool.query(
      `UPDATE products SET name = $1, sku = $2, barcode = $3, description = $4, category_id = $5, supplier_id = $6, 
       cost_price = $7, selling_price = $8, low_stock_threshold = $9, is_active = $10, updated_at = CURRENT_TIMESTAMP
       WHERE id = $11 RETURNING *`,
      [name, sku, barcode, description, category_id, supplier_id, cost_price, selling_price, low_stock_threshold, is_active, id]
    );

    await logAudit(req.headers['x-shop-id'], req.user.userId, 'UPDATE_PRODUCT', 'product', id, { name });

    res.json(updatedProduct.rows[0]);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// Delete product
app.delete('/api/products/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM products WHERE id = $1', [id]);
    await logAudit(req.headers['x-shop-id'], req.user.userId, 'DELETE_PRODUCT', 'product', id, {});
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Get low stock products
app.get('/api/products/low-stock/alerts', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];

    const productsResult = await pool.query(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.shop_id = $1 AND p.stock_quantity <= p.low_stock_threshold AND p.is_active = true
       ORDER BY (p.low_stock_threshold - p.stock_quantity) DESC`,
      [shopId]
    );

    res.json(productsResult.rows);
  } catch (error) {
    console.error('Get low stock products error:', error);
    res.status(500).json({ error: 'Failed to get low stock products' });
  }
});

// Generate barcode QR code
app.get('/api/products/:id/barcode', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const productResult = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    
    if (productResult.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = productResult.rows[0];
    const barcodeData = product.barcode || product.sku;
    const qrCode = await QRCode.toDataURL(barcodeData);
    
    res.json({ qrCode, barcode: barcodeData, product });
  } catch (error) {
    console.error('Generate barcode error:', error);
    res.status(500).json({ error: 'Failed to generate barcode' });
  }
});

// ==================== CUSTOMERS ROUTES ====================

// Get customers
app.get('/api/customers', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];
    const { search } = req.query;

    let query = 'SELECT * FROM customers WHERE shop_id = $1';
    const params = [shopId];

    if (search) {
      query += ` AND (name ILIKE $2 OR email ILIKE $2 OR phone ILIKE $2)`;
      params.push(`%${search}%`);
    }

    query += ' ORDER BY name';

    const customersResult = await pool.query(query, params);
    res.json(customersResult.rows);
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({ error: 'Failed to get customers' });
  }
});

// Create customer
app.post('/api/customers', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];
    const { name, email, phone, address } = req.body;
    const customerId = uuidv4();

    const newCustomer = await pool.query(
      'INSERT INTO customers (id, shop_id, name, email, phone, address) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [customerId, shopId, name, email, phone, address]
    );

    await logAudit(shopId, req.user.userId, 'CREATE_CUSTOMER', 'customer', customerId, { name });

    res.status(201).json(newCustomer.rows[0]);
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ error: 'Failed to create customer' });
  }
});

// ==================== SALES ROUTES ====================

// Get sales
app.get('/api/sales', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];
    const { date, startDate, endDate } = req.query;

    let query = `
      SELECT s.*, c.name as customer_name, u.name as created_by_name
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.id
      LEFT JOIN users u ON s.created_by = u.id
      WHERE s.shop_id = $1
    `;
    const params = [shopId];

    if (date) {
      query += ` AND DATE(s.created_at) = $2`;
      params.push(date);
    } else if (startDate && endDate) {
      query += ` AND DATE(s.created_at) BETWEEN $2 AND $3`;
      params.push(startDate, endDate);
    }

    query += ' ORDER BY s.created_at DESC';

    const salesResult = await pool.query(query, params);
    res.json(salesResult.rows);
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({ error: 'Failed to get sales' });
  }
});

// Get single sale with items
app.get('/api/sales/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const saleResult = await pool.query(
      `SELECT s.*, c.name as customer_name, c.phone as customer_phone, u.name as created_by_name
       FROM sales s
       LEFT JOIN customers c ON s.customer_id = c.id
       LEFT JOIN users u ON s.created_by = u.id
       WHERE s.id = $1`,
      [id]
    );

    if (saleResult.rows.length === 0) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    const itemsResult = await pool.query(
      `SELECT si.*, p.name as product_name, p.sku, p.barcode
       FROM sale_items si
       LEFT JOIN products p ON si.product_id = p.id
       WHERE si.sale_id = $1`,
      [id]
    );

    res.json({
      ...saleResult.rows[0],
      items: itemsResult.rows
    });
  } catch (error) {
    console.error('Get sale error:', error);
    res.status(500).json({ error: 'Failed to get sale' });
  }
});

// Create sale
app.post('/api/sales', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const shopId = req.headers['x-shop-id'];
    const { customer_id, items, payment_method, notes } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'No items in sale' });
    }

    let totalAmount = 0;
    for (const item of items) {
      const productResult = await client.query('SELECT * FROM products WHERE id = $1', [item.product_id]);
      if (productResult.rows.length === 0) {
        throw new Error(`Product not found: ${item.product_id}`);
      }
      if (productResult.rows[0].stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for product: ${productResult.rows[0].name}`);
      }
      totalAmount += productResult.rows[0].selling_price * item.quantity;
    }

    const saleId = uuidv4();
    const receiptNumber = await generateReceiptNumber(shopId);

    await client.query(
      `INSERT INTO sales (id, shop_id, customer_id, total_amount, payment_method, receipt_number, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [saleId, shopId, customer_id, totalAmount, payment_method || 'CASH', receiptNumber, notes, req.user.userId]
    );

    for (const item of items) {
      const productResult = await client.query('SELECT * FROM products WHERE id = $1', [item.product_id]);
      const product = productResult.rows[0];
      const itemTotal = product.selling_price * item.quantity;

      await client.query(
        `INSERT INTO sale_items (id, sale_id, product_id, quantity, unit_price, total_price)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [uuidv4(), saleId, item.product_id, item.quantity, product.selling_price, itemTotal]
      );

      const newQuantity = product.stock_quantity - item.quantity;
      await client.query(
        'UPDATE products SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [newQuantity, item.product_id]
      );

      await client.query(
        `INSERT INTO inventory_adjustments (shop_id, product_id, adjustment_type, quantity_change, previous_quantity, new_quantity, reason, adjusted_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [shopId, item.product_id, 'SALE', -item.quantity, product.stock_quantity, newQuantity, `Sale: ${receiptNumber}`, req.user.userId]
      );
    }

    await client.query('COMMIT');

    await logAudit(shopId, req.user.userId, 'CREATE_SALE', 'sale', saleId, { receipt_number: receiptNumber, total: totalAmount });

    res.status(201).json({
      id: saleId,
      receipt_number: receiptNumber,
      total_amount: totalAmount,
      message: 'Sale completed successfully'
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create sale error:', error);
    res.status(500).json({ error: error.message || 'Failed to create sale' });
  } finally {
    client.release();
  }
});

// Get sales statistics
app.get('/api/sales/stats', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];
    const { period } = req.query;

    let dateCondition = '';
    switch (period) {
      case 'today':
        dateCondition = "AND DATE(s.created_at) = CURRENT_DATE";
        break;
      case 'week':
        dateCondition = "AND s.created_at >= CURRENT_DATE - INTERVAL '7 days'";
        break;
      case 'month':
        dateCondition = "AND s.created_at >= CURRENT_DATE - INTERVAL '30 days'";
        break;
      case 'year':
        dateCondition = "AND s.created_at >= CURRENT_DATE - INTERVAL '365 days'";
        break;
      default:
        dateCondition = "AND DATE(s.created_at) = CURRENT_DATE";
    }

    const totalResult = await pool.query(
      `SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total 
       FROM sales s 
       WHERE s.shop_id = $1 ${dateCondition}`,
      [shopId]
    );

    const hourlyResult = await pool.query(
      `SELECT EXTRACT(HOUR FROM created_at) as hour, COUNT(*) as count, SUM(total_amount) as total
       FROM sales 
       WHERE shop_id = $1 AND DATE(created_at) = CURRENT_DATE
       GROUP BY EXTRACT(HOUR FROM created_at)
       ORDER BY hour`,
      [shopId]
    );

    const topProductsResult = await pool.query(
      `SELECT p.name, SUM(si.quantity) as total_quantity, SUM(si.total_price) as total_revenue
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       JOIN products p ON si.product_id = p.id
       WHERE s.shop_id = $1 ${dateCondition}
       GROUP BY p.id, p.name
       ORDER BY total_revenue DESC
       LIMIT 10`,
      [shopId]
    );

    res.json({
      summary: totalResult.rows[0],
      hourly: hourlyResult.rows,
      topProducts: topProductsResult.rows
    });
  } catch (error) {
    console.error('Get sales stats error:', error);
    res.status(500).json({ error: 'Failed to get sales statistics' });
  }
});

// ==================== ANALYTICS ROUTES ====================

// Get dashboard stats
app.get('/api/analytics/dashboard', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];

    const todayStats = await pool.query(
      `SELECT 
        COUNT(*) as sales_count,
        COALESCE(SUM(total_amount), 0) as sales_total
       FROM sales 
       WHERE shop_id = $1 AND DATE(created_at) = CURRENT_DATE`,
      [shopId]
    );

    const lowStockCount = await pool.query(
      `SELECT COUNT(*) as count FROM products 
       WHERE shop_id = $1 AND stock_quantity <= low_stock_threshold AND is_active = true`,
      [shopId]
    );

    const totalProducts = await pool.query(
      `SELECT COUNT(*) as count, COALESCE(SUM(stock_quantity), 0) as total_stock
       FROM products WHERE shop_id = $1 AND is_active = true`,
      [shopId]
    );

    const totalCustomers = await pool.query(
      'SELECT COUNT(*) as count FROM customers WHERE shop_id = $1',
      [shopId]
    );

    const recentSales = await pool.query(
      `SELECT s.*, c.name as customer_name
       FROM sales s
       LEFT JOIN customers c ON s.customer_id = c.id
       WHERE s.shop_id = $1
       ORDER BY s.created_at DESC
       LIMIT 5`,
      [shopId]
    );

    const lowStockProducts = await pool.query(
      `SELECT * FROM products 
       WHERE shop_id = $1 AND stock_quantity <= low_stock_threshold AND is_active = true
       ORDER BY (low_stock_threshold - stock_quantity) DESC
       LIMIT 5`,
      [shopId]
    );

    const weeklySales = await pool.query(
      `SELECT DATE(created_at) as date, COUNT(*) as count, SUM(total_amount) as total
       FROM sales 
       WHERE shop_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '7 days'
       GROUP BY DATE(created_at)
       ORDER BY date`,
      [shopId]
    );

    res.json({
      today: todayStats.rows[0],
      lowStockCount: lowStockCount.rows[0].count,
      products: totalProducts.rows[0],
      customers: totalCustomers.rows[0],
      recentSales: recentSales.rows,
      lowStockProducts: lowStockProducts.rows,
      weeklySales: weeklySales.rows
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to get dashboard statistics' });
  }
});

// Get inventory analytics
app.get('/api/analytics/inventory', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];

    const inventoryValue = await pool.query(
      `SELECT 
        COALESCE(SUM(stock_quantity * cost_price), 0) as cost_value,
        COALESCE(SUM(stock_quantity * selling_price), 0) as retail_value
       FROM products 
       WHERE shop_id = $1 AND is_active = true`,
      [shopId]
    );

    const byCategory = await pool.query(
      `SELECT c.name, COUNT(p.id) as product_count, COALESCE(SUM(p.stock_quantity), 0) as total_stock
       FROM categories c
       LEFT JOIN products p ON c.id = p.category_id AND p.is_active = true
       WHERE c.shop_id = $1
       GROUP BY c.id, c.name
       ORDER BY total_stock DESC`,
      [shopId]
    );

    const outOfStock = await pool.query(
      `SELECT * FROM products 
       WHERE shop_id = $1 AND stock_quantity = 0 AND is_active = true`,
      [shopId]
    );

    res.json({
      value: inventoryValue.rows[0],
      byCategory: byCategory.rows,
      outOfStock: outOfStock.rows
    });
  } catch (error) {
    console.error('Get inventory analytics error:', error);
    res.status(500).json({ error: 'Failed to get inventory analytics' });
  }
});

// ==================== CSV EXPORT ROUTES ====================

// Export products to CSV
app.get('/api/products/export', authenticateToken, async (req, res) => {
  try {
    const shopId = req.headers['x-shop-id'];

    const productsResult = await pool.query(
      `SELECT p.name, p.sku, p.barcode, p.description, c.name as category, 
              p.cost_price, p.selling_price, p.stock_quantity, p.low_stock_threshold
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.shop_id = $1
       ORDER BY p.name`,
      [shopId]
    );

    const parser = new Parser({
      fields: ['name', 'sku', 'barcode', 'description', 'category', 'cost_price', 'selling_price', 'stock_quantity', 'low_stock_threshold']
    });

    const csv = parser.parse(productsResult.rows);
    
    res.header('Content-Type', 'text/csv');
    res.attachment('products.csv');
    res.send(csv);
  } catch (error) {
    console.error('Export products error:', error);
    res.status(500).json({ error: 'Failed to export products' });
  }
});

// ==================== USERS ROUTES ====================

// Get all users (for staff selection)
app.get('/api/users', authenticateToken, async (req, res) => {
  try {
    const usersResult = await pool.query(
      'SELECT id, name, email, avatar_url FROM users ORDER BY name'
    );
    res.json(usersResult.rows);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
});

// ==================== HEALTH CHECK ====================

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});


// Start server
app.listen(PORT, () => {
  console.log(`🚀 Inventory SaaS API running on http://localhost:${PORT}`);
  console.log(`📊 PostgreSQL database connected`);
});
