const jwt = require('jsonwebtoken');

const verifyToken = (authHeader) => {
  if (!authHeader) return null;
  const token = authHeader.split(' ')[1];
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return { id: decoded.sub, role: decoded.role, email: decoded.email };
  } catch (err) {
    return null;
  }
};

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'Authorization token required. Use header: Authorization: Bearer <token>' });
  }

  const user = verifyToken(authHeader);
  if (!user) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  req.user = user;
  next();
};

// For public routes that behave differently when a valid token is present
// (e.g. scoping "my products"), but must not fail when it's absent/invalid.
const optionalAuthMiddleware = (req, res, next) => {
  const user = verifyToken(req.headers.authorization);
  if (user) req.user = user;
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

module.exports = { authMiddleware, optionalAuthMiddleware, authorizeRoles, verifyToken };
