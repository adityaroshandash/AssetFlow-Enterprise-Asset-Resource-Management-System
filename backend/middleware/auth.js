const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/auth');

const ALLOWED_ROLES = ['Admin', 'Asset Manager', 'Department Head', 'Employee'];

// Verifies the Bearer JWT and populates req.user = { id, role }.
// The frontend must send `Authorization: Bearer <token>` instead of the
// legacy x-user-id / x-user-role headers.
const authenticate = (req, res, next) => {
  const header = req.header('Authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload || !payload.sub || !ALLOWED_ROLES.includes(payload.role)) {
      return res.status(403).json({ error: 'Invalid token claims.' });
    }

    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  next();
};

const checkRole = (allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Insufficient permissions.' });
  }
  next();
};

module.exports = {
  authenticate,
  requireAuth,
  checkRole,
};
