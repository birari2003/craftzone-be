const express = require('express');
const router = express.Router();
const addressController = require('../controllers/addressController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authMiddleware, authorizeRoles('customer'));

router.get('/', addressController.fetchAddresses);
router.post('/', addressController.addAddress);
router.put('/:id', addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);

module.exports = router;
