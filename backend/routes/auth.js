const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authMw, requireRole, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// Helper to generate a random user ID
function generateUserId() {
  return 'usr_' + Math.random().toString(36).substring(2, 11);
}

// ─── LOGIN ──────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const result = await pool.query(
      'SELECT id, email, password_hash, display_name, role, status FROM users WHERE LOWER(email) = LOWER($1)',
      [email.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];

    if (user.status !== 'active') {
      return res.status(403).json({ error: 'Account is deactivated. Contact an administrator.' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role, 
        displayName: user.display_name 
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role,
        status: user.status
      }
    });
  } catch (e) {
    console.error('Login error:', e);
    res.status(500).json({ error: 'Authentication service unavailable' });
  }
});

// ─── REGISTER ───────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, role } = req.body;

    if (!email || !password || !name || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user exists
    const checkUser = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ error: 'This email address is already in use.' });
    }

    const id = generateUserId();
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    await pool.query(
      `INSERT INTO users (id, email, password_hash, display_name, role, status) 
       VALUES ($1, $2, $3, $4, $5, 'active')`,
      [id, email.toLowerCase().trim(), passwordHash, name.trim(), role]
    );

    // Log Audit Entry
    await pool.query(
      `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['USER_REGISTER', 'CREATE', 'auth', null, `Registered account: ${email} with role: ${role}`, email]
    );

    // Issue Token immediately
    const token = jwt.sign(
      { id, email, role, displayName: name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(201).json({
      token,
      user: {
        id,
        email,
        displayName: name,
        role,
        status: 'active'
      }
    });
  } catch (e) {
    console.error('Registration error:', e);
    res.status(500).json({ error: 'Failed to complete registration.' });
  }
});

// ─── VERIFY TOKEN ──────────────────────────────────────────
router.get('/verify', authMw, (req, res) => {
  res.json({
    valid: true,
    user: req.user
  });
});

// ─── ADMIN: GET ALL USERS ──────────────────────────────────
router.get('/users', authMw, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, email, display_name as "displayName", role, status, created_at as "createdAt" 
       FROM users 
       ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (e) {
    console.error('Fetch users error:', e);
    res.status(500).json({ error: 'Failed to retrieve users.' });
  }
});

// ─── ADMIN: CREATE USER PROFILE ─────────────────────────────
router.post('/users', authMw, requireRole('admin'), async (req, res) => {
  try {
    const { email, displayName, role } = req.body;

    if (!email || !displayName || !role) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const checkUser = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email.trim()]);
    if (checkUser.rows.length > 0) {
      return res.status(400).json({ error: 'This email is already registered.' });
    }

    const id = generateUserId();
    const salt = await bcrypt.genSalt(10);
    const defaultPasswordHash = await bcrypt.hash('password123', salt); // default password for profile pre-creations

    await pool.query(
      `INSERT INTO users (id, email, password_hash, display_name, role, status) 
       VALUES ($1, $2, $3, $4, $5, 'active')`,
      [id, email.toLowerCase().trim(), displayName.trim(), role, 'active']
    );

    // Audit log
    await pool.query(
      `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['USER_CREATE', 'CREATE', 'users', null, `Created user profile: ${email} (${role})`, req.user.email]
    );

    res.status(201).json({
      id,
      email,
      displayName,
      role,
      status: 'active',
      createdAt: new Date().toISOString()
    });
  } catch (e) {
    console.error('Admin create user error:', e);
    res.status(500).json({ error: 'Failed to create user profile.' });
  }
});

// ─── ADMIN: UPDATE USER STATUS/ROLE / USER: UPDATE PROFILE ──
router.put('/users/:id', authMw, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, role, displayName } = req.body;

    // Check permissions: only admin can edit other users, but a user can edit their own profile (e.g. displayName)
    if (req.user.role !== 'admin' && req.user.id !== id) {
      return res.status(403).json({ error: 'Access denied. You can only update your own profile.' });
    }

    const findUser = await pool.query('SELECT role, status, email FROM users WHERE id = $1', [id]);
    if (findUser.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = findUser.rows[0];
    let updatedUser;

    if (status !== undefined) {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Only administrators can update user status.' });
      }
      const result = await pool.query(
        'UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, display_name as "displayName", role, status, created_at as "createdAt"',
        [status, id]
      );
      updatedUser = result.rows[0];
      
      // Audit log
      await pool.query(
        `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, 'USER_STATUS_TOGGLE', 'status', user.status, status, req.user.email]
      );
    } else if (role !== undefined) {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Only administrators can update user roles.' });
      }
      const result = await pool.query(
        'UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, display_name as "displayName", role, status, created_at as "createdAt"',
        [role, id]
      );
      updatedUser = result.rows[0];

      // Audit log
      await pool.query(
        `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, 'USER_ROLE_CHANGE', 'role', user.role, role, req.user.email]
      );
    } else if (displayName !== undefined) {
      const result = await pool.query(
        'UPDATE users SET display_name = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, display_name as "displayName", role, status, created_at as "createdAt"',
        [displayName.trim(), id]
      );
      updatedUser = result.rows[0];
    } else {
      return res.status(400).json({ error: 'No update parameters specified.' });
    }

    res.json(updatedUser);
  } catch (e) {
    console.error('Update user error:', e);
    res.status(500).json({ error: 'Failed to update user profile.' });
  }
});

module.exports = router;
