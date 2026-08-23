const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

// Only the user themselves or an admin may access/modify a given :id
const selfOrAdmin = (req, res, next) => {
  if (req.user.role === 'admin' || String(req.user.id) === String(req.params.id)) {
    return next();
  }
  return res.status(403).json({ error: 'Access forbidden: Insufficient permissions' });
};

router.get('/', authMiddleware, authorizeRoles('admin'), userController.fetchUsers);
router.get('/:id', authMiddleware, selfOrAdmin, userController.fetchUserById);
router.put('/:id', authMiddleware, selfOrAdmin, userController.updateUser);
router.put('/:id/status', authMiddleware, authorizeRoles('admin'), userController.updateUserStatus);
router.delete('/:id', authMiddleware, authorizeRoles('admin'), userController.deleteUser);

module.exports = router;
