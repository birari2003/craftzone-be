const express = require('express');
const router = express.Router();
const couponController = require('../controllers/couponController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/validate', authMiddleware, authorizeRoles('customer'), couponController.validateCoupon);

router.get('/', authMiddleware, authorizeRoles('seller', 'admin'), couponController.fetchCoupons);
router.post('/', authMiddleware, authorizeRoles('seller', 'admin'), couponController.addCoupon);
router.put('/:id', authMiddleware, authorizeRoles('seller', 'admin'), couponController.updateCoupon);
router.delete('/:id', authMiddleware, authorizeRoles('seller', 'admin'), couponController.deleteCoupon);

module.exports = router;
