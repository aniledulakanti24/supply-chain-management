const express = require('express');
const pool = require('../config/db');
const { authMw } = require('../middleware/auth');

const router = express.Router();

// ─── GET AUDIT LOGS ──────────────────────────────────────────
router.get('/', authMw, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, order_id as "orderId", action, field, 
              old_value as "oldValue", new_value as "newValue", 
              editor, timestamp 
       FROM audit_logs 
       ORDER BY timestamp DESC 
       LIMIT 100`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch audit logs error:', err);
    res.status(500).json({ error: 'Failed to retrieve audit log trail' });
  }
});

// ─── WRITE MOCK AUDIT ENTRY (OPTIONAL API PORT) ────────────────
router.post('/', authMw, async (req, res) => {
  try {
    const { orderId, action, field, oldValue, newValue, editor } = req.body;
    
    if (!action) {
      return res.status(400).json({ error: 'Action is required' });
    }

    await pool.query(
      `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [orderId, action, field, oldValue, newValue, editor || req.user.email]
    );

    res.status(201).json({ message: 'Audit entry recorded successfully' });
  } catch (err) {
    console.error('Write audit log error:', err);
    res.status(500).json({ error: 'Failed to write audit entry' });
  }
});

module.exports = router;
