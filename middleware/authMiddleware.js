const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'Authorization token required. Use header: Authorization: Bearer <token>' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Invalid token format' });
  }

  const tokenMatch = token.match(/^(superadmin|admin):(\d+)$/);
  if (tokenMatch) {
    req.user = {
      id: Number(tokenMatch[2]),
      role: tokenMatch[1] === 'superadmin' ? 'super admin' : 'admin'
    };
  } else if (token.includes('superadmin')) {
    req.user = { id: 1, role: 'super admin' };
  } else if (token.includes('admin')) {
    req.user = { id: 1, role: 'admin' };
  } else {
    req.user = { id: 3, role: 'customer' };
  }

  next();
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access forbidden: Insufficient permissions' });
    }
    next();
  };
};

module.exports = { authMiddleware, authorizeRoles };
