const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', authMiddleware, authorizeRoles('admin', 'super admin'), categoryController.fetchCategories);
router.get('/:id', authMiddleware, authorizeRoles('admin', 'super admin'), categoryController.fetchCategoryById);
router.post('/', authMiddleware, authorizeRoles('admin', 'super admin'), categoryController.addCategory);
router.put('/:id', authMiddleware, authorizeRoles('admin', 'super admin'), categoryController.updateCategory);
router.delete('/:id', authMiddleware, authorizeRoles('admin', 'super admin'), categoryController.deleteCategory);

module.exports = router;
