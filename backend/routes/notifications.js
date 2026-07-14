const express = require('express');
const pool = require('../config/db');
const { authMw } = require('../middleware/auth');

const router = express.Router();

// ─── GET NOTIFICATIONS BY ROLE ───────────────────────────────
router.get('/', authMw, async (req, res) => {
  try {
    const roleFilter = req.query.role || req.user.role;
    
    const result = await pool.query(
      `SELECT id, title, message, role, read, created_at as "createdAt"
       FROM notifications 
       WHERE role = $1 
       ORDER BY created_at DESC 
       LIMIT 50`,
      [roleFilter]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch notifications error:', err);
    res.status(500).json({ error: 'Failed to retrieve notifications' });
  }
});

// ─── MARK SINGLE NOTIFICATION AS READ ────────────────────────
router.put('/:id/read', authMw, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      'UPDATE notifications SET read = TRUE WHERE id = $1',
      [id]
    );
    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    console.error('Update notification error:', err);
    res.status(500).json({ error: 'Failed to update notification status' });
  }
});

// ─── MARK ALL ROLE NOTIFICATIONS AS READ ─────────────────────
router.put('/read-all', authMw, async (req, res) => {
  try {
    const roleFilter = req.body.role || req.user.role;
    
    await pool.query(
      'UPDATE notifications SET read = TRUE WHERE role = $1 AND read = FALSE',
      [roleFilter]
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    console.error('Mark all notifications error:', err);
    res.status(500).json({ error: 'Failed to update notifications' });
  }
});

module.exports = router;
