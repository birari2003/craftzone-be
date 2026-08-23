const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { authMiddleware, optionalAuthMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

// Public reads (craftzone-fe browsing, seller product-form dropdowns)
router.get('/', optionalAuthMiddleware, categoryController.fetchCategories);
router.get('/:id', categoryController.fetchCategoryById);

// Admin-only writes — categories are a platform-managed taxonomy, not per-seller.
// Sellers request new ones via /api/category-requests instead.
router.post('/', authMiddleware, authorizeRoles('admin'), categoryController.addCategory);
router.put('/:id', authMiddleware, authorizeRoles('admin'), categoryController.updateCategory);
router.delete('/:id', authMiddleware, authorizeRoles('admin'), categoryController.deleteCategory);

module.exports = router;
