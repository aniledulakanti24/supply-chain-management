-- Drop tables if they exist (clean setup, optional)
-- DROP TABLE IF EXISTS audit_logs;
-- DROP TABLE IF EXISTS notifications;
-- DROP TABLE IF EXISTS inventory;
-- DROP TABLE IF EXISTS orders;
-- DROP TABLE IF EXISTS users;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(100) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders Table
CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(100) PRIMARY KEY,
  client_name VARCHAR(255) NOT NULL,
  client_mobile VARCHAR(50) NOT NULL,
  client_email VARCHAR(255) NOT NULL,
  company_name VARCHAR(255) NOT NULL,
  product_type VARCHAR(100) NOT NULL,
  quantity INTEGER NOT NULL,
  dispatch_date DATE NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  pi_url TEXT,
  pi_file_name VARCHAR(255),
  status VARCHAR(50) DEFAULT 'pending',
  rejection_reason TEXT,
  production_status VARCHAR(100) DEFAULT 'Pending',
  estimated_delivery_date DATE,
  actual_delivery_date DATE,
  priority VARCHAR(50) DEFAULT 'Normal',
  created_by VARCHAR(255),
  factory_notes TEXT,
  pending_deductions JSONB,
  materials_deduction_logged JSONB DEFAULT '[]'::jsonb,
  booking_vendor VARCHAR(255),
  booking_date DATE,
  tracking_number VARCHAR(255),
  assigned_to VARCHAR(255),
  comments TEXT,
  salesperson_name VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Inventory Table
CREATE TABLE IF NOT EXISTS inventory (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  quantity DECIMAL(12, 2) DEFAULT 0.00,
  unit VARCHAR(50) NOT NULL,
  low_stock_alert DECIMAL(12, 2) DEFAULT 0.00,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  role VARCHAR(50) NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  order_id VARCHAR(100),
  action VARCHAR(100) NOT NULL,
  field VARCHAR(100),
  old_value TEXT,
  new_value TEXT,
  editor VARCHAR(255),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
