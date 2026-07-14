const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/production_management';

const isLocalhost = connectionString.includes('localhost') || connectionString.includes('127.0.0.1');

const poolConfig = {
  connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
};

// Only require SSL if we're not running on localhost (e.g. cloud database like Neon or AWS RDS)
if (!isLocalhost) {
  poolConfig.ssl = {
    rejectUnauthorized: false
  };
}

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('❌ Unexpected connection pool error:', err);
});

// Non-blocking connection check on startup
pool.connect()
  .then(c => {
    c.release();
    console.log('✅ Connected to PostgreSQL Database');
  })
  .catch(e => {
    console.error('❌ DB connection error:', e.message);
    console.error('👉 Please make sure PostgreSQL is running and DATABASE_URL in backend/.env is correct.');
  });

module.exports = pool;
