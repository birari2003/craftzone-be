const express = require('express');
const router = express.Router();
const shippingAreaController = require('../controllers/shippingAreaController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/mine', authMiddleware, authorizeRoles('seller'), shippingAreaController.fetchMyAreas);
router.get('/seller/:sellerId', shippingAreaController.fetchAreasForSeller);
router.post('/check', shippingAreaController.checkServiceability);

router.post('/', authMiddleware, authorizeRoles('seller'), shippingAreaController.addArea);
router.delete('/:id', authMiddleware, authorizeRoles('seller'), shippingAreaController.deleteArea);

module.exports = router;
