const express = require('express');
const router = express.Router();
const categoryRequestController = require('../controllers/categoryRequestController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authMiddleware);

router.get('/', authorizeRoles('admin', 'seller'), categoryRequestController.fetchRequests);
router.post('/', authorizeRoles('seller'), categoryRequestController.createRequest);
router.put('/:id', authorizeRoles('admin'), categoryRequestController.resolveRequest);

module.exports = router;
