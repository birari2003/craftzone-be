const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authMiddleware, authorizeRoles('customer'));

router.get('/', cartController.fetchCart);
router.delete('/', cartController.clearCart);
router.post('/items', cartController.addItem);
router.put('/items/:id', cartController.updateItem);
router.delete('/items/:id', cartController.removeItem);

module.exports = router;
