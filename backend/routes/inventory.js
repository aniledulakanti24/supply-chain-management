const express = require('express');
const pool = require('../config/db');
const { authMw } = require('../middleware/auth');

const router = express.Router();

// ─── GET ALL INVENTORY ITEMS ─────────────────────────────────
router.get('/', authMw, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, quantity, unit, low_stock_alert as "lowStockAlert", updated_at as "updatedAt"
       FROM inventory 
       ORDER BY name ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch inventory error:', err);
    res.status(500).json({ error: 'Failed to retrieve warehouse inventory' });
  }
});

// ─── CREATE INVENTORY RECORD ──────────────────────────────────
router.post('/', authMw, async (req, res) => {
  try {
    const { name, quantity, unit, lowStockAlert } = req.body;

    if (!name || quantity === undefined || !unit || lowStockAlert === undefined) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const checkExists = await pool.query('SELECT id FROM inventory WHERE LOWER(name) = LOWER($1)', [name.trim()]);
    if (checkExists.rows.length > 0) {
      return res.status(400).json({ error: 'A material with this name already exists' });
    }

    const insertResult = await pool.query(
      `INSERT INTO inventory (name, quantity, unit, low_stock_alert) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id`,
      [name.trim(), parseFloat(quantity), unit.trim(), parseFloat(lowStockAlert)]
    );

    const newItemId = insertResult.rows[0].id;

    // Log Audit Entry
    await pool.query(
      `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        'INVENTORY_CREATE',
        'INVENTORY_CREATE',
        'inventory',
        null,
        `Added new material: ${name} (${quantity} ${unit})`,
        req.user.email || 'office-operator'
      ]
    );

    res.status(201).json({ id: newItemId, message: 'Material registered successfully' });
  } catch (err) {
    console.error('Create inventory error:', err);
    res.status(500).json({ error: 'Failed to register material' });
  }
});

// ─── RESTOCK MATERIAL ─────────────────────────────────────────
router.put('/:id', authMw, async (req, res) => {
  try {
    const { id } = req.params;
    const { restockQty } = req.body;

    if (restockQty === undefined || parseFloat(restockQty) <= 0) {
      return res.status(400).json({ error: 'Replenish quantity must be greater than zero' });
    }

    // Fetch existing item
    const itemRes = await pool.query('SELECT * FROM inventory WHERE id = $1', [id]);
    if (itemRes.rows.length === 0) {
      return res.status(404).json({ error: 'Material not found' });
    }
    const item = itemRes.rows[0];

    const addition = parseFloat(restockQty);
    const currentQty = parseFloat(item.quantity);
    const nextQty = currentQty + addition;

    await pool.query(
      'UPDATE inventory SET quantity = $1, updated_at = NOW() WHERE id = $2',
      [nextQty, id]
    );

    // Log Audit entry
    await pool.query(
      `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        id,
        'INVENTORY_RESTOCK',
        'quantity',
        `${currentQty} ${item.unit}`,
        `${nextQty} ${item.unit} (Added ${addition})`,
        req.user.email || 'office-operator'
      ]
    );

    res.json({ message: 'Stock levels replenished successfully' });
  } catch (err) {
    console.error('Restock material error:', err);
    res.status(500).json({ error: 'Failed to replenish material stock' });
  }
});

module.exports = router;
