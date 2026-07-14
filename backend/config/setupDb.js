const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./db');

async function setupDatabase() {
  try {
    console.log('🔄 Initializing database tables...');
    
    // Read and run schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    await pool.query(schemaSql);
    console.log('✅ Tables created or verified successfully.');

    // Ensure logistics columns exist in orders table
    await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS booking_vendor VARCHAR(255)');
    await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS booking_date DATE');
    await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(255)');
    await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(255)');
    await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS comments TEXT');
    await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS salesperson_name VARCHAR(255)');

    // 1. Seed default users if users table is empty
    const userCountResult = await pool.query('SELECT COUNT(*) FROM users');
    const userCount = parseInt(userCountResult.rows[0].count, 10);
    
    if (userCount === 0) {
      console.log('🌱 Seeding default staff accounts...');
      
      const salt = await bcrypt.genSalt(10);
      const defaultPasswordHash = await bcrypt.hash('password123', salt);
      
      const defaultUsers = [
        { id: 'usr_admin', email: 'admin@company.com', displayName: 'Administrator', role: 'admin' },
        { id: 'usr_sales', email: 'sales@company.com', displayName: 'Sales Executive', role: 'sales' },
        { id: 'usr_office', email: 'office@company.com', displayName: 'Office Operator', role: 'office' },
        { id: 'usr_factory', email: 'factory@company.com', displayName: 'Factory Lead', role: 'factory' }
      ];
      
      for (const u of defaultUsers) {
        await pool.query(
          `INSERT INTO users (id, email, password_hash, display_name, role, status) 
           VALUES ($1, $2, $3, $4, $5, 'active')`,
          [u.id, u.email, defaultPasswordHash, u.displayName, u.role]
        );
      }
      console.log('✅ Default users seeded successfully. (Password: password123 for all)');
    }

    // 2. Seed default raw materials if inventory table is empty
    const inventoryCountResult = await pool.query('SELECT COUNT(*) FROM inventory');
    const inventoryCount = parseInt(inventoryCountResult.rows[0].count, 10);
    
    if (inventoryCount === 0) {
      console.log('🌱 Seeding default ingredients inventory...');
      const defaultMaterials = [
        { name: 'Wheat Flour', quantity: 1500.0, unit: 'kg', low_stock_alert: 300.0 },
        { name: 'Sugar', quantity: 800.0, unit: 'kg', low_stock_alert: 150.0 },
        { name: 'Cocoa Powder', quantity: 250.0, unit: 'kg', low_stock_alert: 50.0 },
        { name: 'Yeast', quantity: 100.0, unit: 'kg', low_stock_alert: 20.0 },
        { name: 'Packing Boxes', quantity: 5000.0, unit: 'pcs', low_stock_alert: 1000.0 },
        { name: 'Milk', quantity: 600.0, unit: 'liters', low_stock_alert: 100.0 }
      ];
      
      for (const m of defaultMaterials) {
        await pool.query(
          `INSERT INTO inventory (name, quantity, unit, low_stock_alert) 
           VALUES ($1, $2, $3, $4)`,
          [m.name, m.quantity, m.unit, m.low_stock_alert]
        );
      }
      console.log('✅ Default inventory seeded successfully.');
    }
    
    console.log('🎉 Database setup complete.');
  } catch (err) {
    console.error('❌ Database setup failed:', err.message);
    throw err;
  }
}

// Allow running directly from command line
if (require.main === module) {
  setupDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = setupDatabase;
