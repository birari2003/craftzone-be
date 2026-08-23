const express = require('express');
const router = express.Router();
const subCategoryController = require('../controllers/subCategoryController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', subCategoryController.fetchSubCategories);
router.get('/:id', subCategoryController.fetchSubCategoryById);

router.post('/', authMiddleware, authorizeRoles('admin'), subCategoryController.addSubCategory);
router.put('/:id', authMiddleware, authorizeRoles('admin'), subCategoryController.updateSubCategory);
router.delete('/:id', authMiddleware, authorizeRoles('admin'), subCategoryController.deleteSubCategory);

module.exports = router;
