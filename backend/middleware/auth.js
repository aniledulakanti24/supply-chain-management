const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'production_management_system_super_secret_jwt_key_2026';

// JWT Authentication Middleware
function authMw(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required. Please sign in.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // Contains: { id, email, role, displayName }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }
    return res.status(401).json({ error: 'Invalid or malformed access token.' });
  }
}

// Role authorization middleware factory
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    
    const role = req.user.role;
    if (!allowedRoles.includes(role)) {
      return res.status(403).json({ 
        error: `Access denied. Requires role: ${allowedRoles.join(' or ')} (Current: ${role})` 
      });
    }
    next();
  };
}

module.exports = {
  authMw,
  requireRole,
  JWT_SECRET,
};
