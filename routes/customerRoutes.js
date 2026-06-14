const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { validateCustomer } = require('../middleware/validationMiddleware');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

// Public Customer signup route
router.post('/', validateCustomer, customerController.addCustomer);

// Protected Customer endpoints
router.get('/', authMiddleware, authorizeRoles('admin', 'super admin'), customerController.fetchCustomers);
router.get('/:id', authMiddleware, authorizeRoles('admin', 'super admin', 'customer'), customerController.fetchCustomerById);
router.put('/:id', authMiddleware, authorizeRoles('admin', 'super admin', 'customer'), validateCustomer, customerController.updateCustomer);
router.delete('/:id', authMiddleware, authorizeRoles('admin', 'super admin'), customerController.deleteCustomer);

module.exports = router;
