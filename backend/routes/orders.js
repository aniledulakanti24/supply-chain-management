const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/db');
const { authMw } = require('../middleware/auth');

const router = express.Router();

// ─── MULTER CONFIGURATION ────────────────────────────────────
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}_${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Helper to generate unique order ID (matching Firestore-like formats)
function generateOrderId() {
  return 'ord_' + Math.random().toString(36).substring(2, 12);
}

// ─── GET ALL ORDERS ──────────────────────────────────────────
router.get('/', authMw, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, client_name as "clientName", client_mobile as "clientMobile", 
              client_email as "clientEmail", company_name as "companyName", 
              product_type as "productType", quantity, dispatch_date as "dispatchDate", 
              amount, pi_url as "piUrl", pi_file_name as "piFileName", status, 
              rejection_reason as "rejectionReason", production_status as "productionStatus", 
              estimated_delivery_date as "estimatedDeliveryDate", 
              actual_delivery_date as "actualDeliveryDate", priority, 
              created_by as "createdBy", factory_notes as "factoryNotes", 
              pending_deductions as "pendingDeductions", 
              materials_deduction_logged as "materialsDeductionLogged",
              booking_vendor as "bookingVendor", booking_date as "bookingDate",
              tracking_number as "trackingNumber", assigned_to as "assignedTo",
              comments,
              salesperson_name as "salespersonName",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM orders 
       ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch orders error:', err);
    res.status(500).json({ error: 'Failed to retrieve orders' });
  }
});

// ─── GET SINGLE ORDER ────────────────────────────────────────
router.get('/:id', authMw, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, client_name as "clientName", client_mobile as "clientMobile", 
              client_email as "clientEmail", company_name as "companyName", 
              product_type as "productType", quantity, dispatch_date as "dispatchDate", 
              amount, pi_url as "piUrl", pi_file_name as "piFileName", status, 
              rejection_reason as "rejectionReason", production_status as "productionStatus", 
              estimated_delivery_date as "estimatedDeliveryDate", 
              actual_delivery_date as "actualDeliveryDate", priority, 
              created_by as "createdBy", factory_notes as "factoryNotes", 
              pending_deductions as "pendingDeductions", 
              materials_deduction_logged as "materialsDeductionLogged",
              booking_vendor as "bookingVendor", booking_date as "bookingDate",
              tracking_number as "trackingNumber", assigned_to as "assignedTo",
              comments,
              salesperson_name as "salespersonName",
              created_at as "createdAt", updated_at as "updatedAt"
       FROM orders 
       WHERE id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Fetch order detail error:', err);
    res.status(500).json({ error: 'Failed to retrieve order details' });
  }
});

// ─── CREATE ORDER ────────────────────────────────────────────
// Handles both JSON and multipart form data for uploading files
router.post('/', authMw, upload.single('piFile'), async (req, res) => {
  try {
    // Form fields are parsed by multer or express.json
    const {
      clientName, clientMobile, clientEmail, companyName,
      productType, quantity, dispatchDate, amount, priority, comments, salespersonName
    } = req.body;

    if (!clientName || !clientMobile || !clientEmail || !companyName || !quantity || !dispatchDate || !amount) {
      return res.status(400).json({ error: 'Required fields are missing' });
    }

    let piUrl = '';
    let piFileName = '';

    if (req.file) {
      piFileName = req.file.originalname;
      // Express server will serve static files from '/uploads'
      piUrl = `/uploads/${req.file.filename}`;
    }

    const orderId = generateOrderId();
    const createdBy = req.user.email;

    await pool.query(
      `INSERT INTO orders (
        id, client_name, client_mobile, client_email, company_name,
        product_type, quantity, dispatch_date, amount, pi_url,
        pi_file_name, status, production_status, priority, created_by, comments, salesperson_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
      [
        orderId, clientName, clientMobile, clientEmail, companyName,
        productType, parseInt(quantity, 10), dispatchDate, parseFloat(amount),
        piUrl, piFileName, 'pending', 'Pending', priority || 'Normal', createdBy, comments || '', salespersonName || createdBy
      ]
    );

    // 1. Dispatch Notification to Factory
    await pool.query(
      `INSERT INTO notifications (title, message, role) 
       VALUES ($1, $2, $3)`,
      [
        'New Order Received',
        `Order #${orderId.substring(0, 5)} for ${companyName} (${productType} - Qty: ${quantity}) requires factory review.`,
        'factory'
      ]
    );

    // 2. Write Audit Log
    await pool.query(
      `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        orderId,
        'CREATE',
        'order',
        null,
        `Created order for ${companyName} (Amount: $${amount})`,
        createdBy
      ]
    );

    res.status(201).json({ id: orderId, message: 'Order submitted successfully' });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// ─── UPDATE ORDER ────────────────────────────────────────────
// Port of Firebase update + Cloud function triggers for inventory auto-deduction
router.put('/:id', authMw, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    
    // Fetch current order data
    const fetchRes = await client.query('SELECT * FROM orders WHERE id = $1', [id]);
    if (fetchRes.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    const currentOrder = fetchRes.rows[0];

    const {
      status, productionStatus, estimatedDeliveryDate,
      actualDeliveryDate, priority, factoryNotes, rejectionReason,
      pendingDeductions, bookingVendor, bookingDate, trackingNumber,
      assignedTo, dispatchDate, comments, salespersonName
    } = req.body;

    await client.query('BEGIN');

    // 1. Check if we need to auto-deduct inventory
    let updatedMaterialsDeductionLogged = currentOrder.materials_deduction_logged || [];
    let shouldUpdateDeductions = false;

    if (pendingDeductions && Object.keys(pendingDeductions).length > 0) {
      shouldUpdateDeductions = true;
      const logs = [];

      // Loop through deductions
      for (const [name, amount] of Object.entries(pendingDeductions)) {
        const deductionAmount = parseFloat(amount);
        if (deductionAmount > 0) {
          // Fetch inventory item
          const invRes = await client.query('SELECT id, quantity, unit FROM inventory WHERE name = $1', [name]);
          if (invRes.rows.length > 0) {
            const item = invRes.rows[0];
            const currentQty = parseFloat(item.quantity);
            const newQty = Math.max(0, currentQty - deductionAmount);

            // Update inventory
            await client.query(
              'UPDATE inventory SET quantity = $1, updated_at = NOW() WHERE id = $2',
              [newQty, item.id]
            );

            logs.push(`${deductionAmount} ${item.unit} of ${name}`);
          }
        }
      }

      if (logs.length > 0) {
        // Update deduction logs
        const logEntry = {
          timestamp: new Date().toISOString(),
          details: logs.join(', ')
        };
        updatedMaterialsDeductionLogged.push(logEntry);

        // Write an audit log entry for inventory deduction
        await client.query(
          `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor) 
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            id,
            'CLOUD_FUNCTION_DEDUCT',
            'inventory',
            'triggered',
            `Auto-deducted inventory by trigger: ${logs.join(', ')}`,
            'system-trigger'
          ]
        );
      }
    }

    // 2. Perform field updates dynamically
    const fieldsToUpdate = {};
    const params = [];
    let paramCounter = 1;

    if (status !== undefined) {
      fieldsToUpdate.status = status;
      if (status !== currentOrder.status) {
        let auditAction = 'STATUS_UPDATE';
        let auditNewVal = status;
        if (status === 'shipped') {
          auditAction = 'LOGISTICS_SHIP';
          auditNewVal = `shipped via ${bookingVendor || 'Carrier'} (tracking: ${trackingNumber || 'N/A'})`;
        } else if (status === 'delivered') {
          auditAction = 'DELIVERY_CONFIRM';
        }
        await client.query(
          `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor) 
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [id, auditAction, 'status', currentOrder.status, auditNewVal, req.user.email]
        );
      }
    }
    if (productionStatus !== undefined) {
      fieldsToUpdate.production_status = productionStatus;
      if (productionStatus !== currentOrder.production_status) {
        await client.query(
          `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor) 
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [id, 'PRODUCTION_STATUS_UPDATE', 'productionStatus', currentOrder.production_status, productionStatus, req.user.email]
        );
      }
    }
    if (estimatedDeliveryDate !== undefined) {
      fieldsToUpdate.estimated_delivery_date = estimatedDeliveryDate || null;
    }
    if (actualDeliveryDate !== undefined) {
      fieldsToUpdate.actual_delivery_date = actualDeliveryDate || null;
    }
    if (priority !== undefined || assignedTo !== undefined) {
      const oldPriority = currentOrder.priority || 'Normal';
      const oldAssignedTo = currentOrder.assigned_to || 'None';
      
      const newPriority = priority !== undefined ? priority : oldPriority;
      const newAssignedTo = assignedTo !== undefined ? assignedTo : oldAssignedTo;

      if (priority !== undefined) {
        fieldsToUpdate.priority = priority;
      }
      if (assignedTo !== undefined) {
        fieldsToUpdate.assigned_to = assignedTo;
      }

      if (newPriority !== oldPriority || newAssignedTo !== oldAssignedTo) {
        await client.query(
          `INSERT INTO audit_logs (order_id, action, field, old_value, new_value, editor) 
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            id, 
            'TASK_ASSIGN', 
            'taskConfig', 
            `Assign: ${oldAssignedTo}, Priority: ${oldPriority}`, 
            `Assign: ${newAssignedTo}, Priority: ${newPriority}`, 
            req.user.email
          ]
        );
      }

      if (priority !== undefined && priority !== oldPriority) {
        await client.query(
          `INSERT INTO notifications (title, message, role) VALUES ($1, $2, $3)`,
          ['Priority Level Altered', `Order #${id.substring(0, 5)} for ${currentOrder.company_name} escalated from ${oldPriority} to ${priority}.`, 'factory']
        );
      }
    }
    if (dispatchDate !== undefined) {
      fieldsToUpdate.dispatch_date = dispatchDate;
    }
    if (comments !== undefined) {
      fieldsToUpdate.comments = comments;
    }
    if (salespersonName !== undefined) {
      fieldsToUpdate.salesperson_name = salespersonName;
    }
    if (factoryNotes !== undefined) {
      fieldsToUpdate.factory_notes = factoryNotes;
    }
    if (rejectionReason !== undefined) {
      fieldsToUpdate.rejection_reason = rejectionReason;
    }
    if (bookingVendor !== undefined) {
      fieldsToUpdate.booking_vendor = bookingVendor;
    }
    if (bookingDate !== undefined) {
      fieldsToUpdate.booking_date = bookingDate || null;
    }
    if (trackingNumber !== undefined) {
      fieldsToUpdate.tracking_number = trackingNumber;
    }

    // Include the deduction modifications
    fieldsToUpdate.pending_deductions = null; // Always clean up so we don't double-deduct
    fieldsToUpdate.materials_deduction_logged = JSON.stringify(updatedMaterialsDeductionLogged);
    fieldsToUpdate.updated_at = new Date();

    const setClauses = [];
    for (const [key, val] of Object.entries(fieldsToUpdate)) {
      setClauses.push(`${key} = $${paramCounter}`);
      params.push(val);
      paramCounter++;
    }

    params.push(id);
    const updateQuery = `UPDATE orders SET ${setClauses.join(', ')} WHERE id = $${paramCounter}`;
    await client.query(updateQuery, params);

    // 3. Dispatch Live Notifications on status triggers
    if (status && status !== currentOrder.status) {
      if (status === 'accepted') {
        await client.query(
          `INSERT INTO notifications (title, message, role) VALUES ($1, $2, $3)`,
          ['Order Accepted', `Order #${id.substring(0, 5)} has been approved by the factory team and queued.`, 'sales']
        );
      } else if (status === 'rejected') {
        await client.query(
          `INSERT INTO notifications (title, message, role) VALUES ($1, $2, $3)`,
          ['Order Rejected', `Order #${id.substring(0, 5)} was rejected. Reason: ${rejectionReason || 'N/A'}`, 'sales']
        );
      } else if (status === 'shipped') {
        await client.query(
          `INSERT INTO notifications (title, message, role) VALUES ($1, $2, $3)`,
          ['Order Dispatched', `Order #${id.substring(0, 5)} for ${currentOrder.company_name} has been shipped via ${bookingVendor || 'Carrier'} (Tracking: ${trackingNumber || 'N/A'}).`, 'sales']
        );
      } else if (status === 'delivered') {
        await client.query(
          `INSERT INTO notifications (title, message, role) VALUES ($1, $2, $3)`,
          ['Order Delivered', `Order #${id.substring(0, 5)} for ${currentOrder.company_name} has been confirmed delivered.`, 'sales']
        );
      }
    }

    if (productionStatus && productionStatus !== currentOrder.production_status) {
      if (productionStatus === 'Completed') {
        // Notify logistics / office
        await client.query(
          `INSERT INTO notifications (title, message, role) VALUES ($1, $2, $3)`,
          ['Order Completed', `Order #${id.substring(0, 5)} production is finished! Ready for delivery scheduling.`, 'office']
        );
      }
    }

    await client.query('COMMIT');
    res.json({ message: 'Order updated successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Update order error:', err);
    res.status(500).json({ error: 'Failed to update order' });
  } finally {
    client.release();
  }
});

module.exports = router;
