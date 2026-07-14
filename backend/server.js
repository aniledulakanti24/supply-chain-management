const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const setupDatabase = require('./config/setupDb');
const pool = require('./config/db');

require('dotenv').config();

const app = express();

// Secure server headers with Helmet
app.use(helmet({
  crossOriginResourcePolicy: false, // Allow serving upload files to local React app
}));

app.set('trust proxy', 1);

// Configure CORS
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://localhost:5173').split(',');
app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin, matched configurations, or any local localhost/127.0.0.1 port
    if (
      !origin || 
      allowedOrigins.includes(origin) || 
      origin.startsWith('http://localhost:') || 
      origin.startsWith('http://127.0.0.1:')
    ) {
      return cb(null, true);
    }
    cb(new Error(`CORS policy restricts access from origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Express request rate limiting (adjusted for frequent dashboard polling)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10000, // limit each IP to 10,000 requests per window to accommodate active dashboard pollers
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Stricter rate limiting for authentication routes to prevent brute-force attacks
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 login/register requests per window
  message: 'Too many authentication attempts from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Parse JSON request bodies
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve file uploads statically so the frontend can access proforma invoices
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── ROUTE REGISTERING ───────────────────────────────────────
app.use('/api/auth', require('./routes/auth'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/audit-logs', require('./routes/auditLogs'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'UP', timestamp: new Date() });
});

// Centralized error handling middleware
app.use((err, req, res, next) => {
  console.error('🔥 Server Error Catch:', err);
  res.status(500).json({ error: err.message || 'Internal server error occurred.' });
});

// ─── START SERVER AND INTIALIZE DATABASE ─────────────────────
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, async () => {
  console.log(`🚀 Production Management API Server running on port ${PORT}`);
  try {
    await setupDatabase();
  } catch (dbErr) {
    console.error('⚠️ DB setup failed on startup, server running without tables verified.');
  }
});

// Graceful shutdowns
const gracefulShutdown = () => {
  console.log('🛑 Shutting down server gracefully...');
  server.close(() => {
    pool.end();
    console.log('💤 Server and database connections closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
