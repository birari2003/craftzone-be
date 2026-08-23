const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const userController = require('../controllers/userController');
const orderController = require('../controllers/orderController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authMiddleware, authorizeRoles('admin'));

router.get('/sellers', adminController.fetchSellers);
router.put('/sellers/:id/approve', adminController.toggleSellerApproval);
router.get('/users', userController.fetchUsers);
router.get('/orders', orderController.fetchOrders);

module.exports = router;
