const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { validateAdmin } = require('../middleware/validationMiddleware');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

router.post('/login', adminController.loginAdmin);

// CRUD Admin endpoints protected by middleware
router.get('/', authMiddleware, authorizeRoles('admin', 'super admin'), adminController.fetchAdmins);
router.get('/:id', authMiddleware, authorizeRoles('admin', 'super admin'), adminController.fetchAdminById);
router.post('/', authMiddleware, authorizeRoles('super admin'), validateAdmin, adminController.addAdmin);
router.put('/:id', authMiddleware, authorizeRoles('super admin', 'admin'), validateAdmin, adminController.updateAdmin);
router.delete('/:id', authMiddleware, authorizeRoles('super admin'), adminController.deleteAdmin);

module.exports = router;
