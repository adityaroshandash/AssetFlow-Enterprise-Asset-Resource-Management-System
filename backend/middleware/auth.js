const ATTEMPT_AUTH = (req, res, next) => {
  const userId = req.header('x-user-id');
  const userRole = req.header('x-user-role');

  if (!userId || !userRole) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const allowedRoles = ['Admin', 'Asset Manager', 'Department Head', 'Employee'];
  if (!allowedRoles.includes(userRole)) {
    return res.status(403).json({ error: 'Invalid role supplied.' });
  }

  req.user = { id: userId, role: userRole };
  next();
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
  ATTEMPT_AUTH,
  requireAuth,
  checkRole,
};
