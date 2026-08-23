const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

// Nested under /api/products/:id/reviews in server.js is not how Express routers merge params
// by default, so these are mounted directly at /api/reviews and /api/products/:id/reviews below.
router.delete('/:id', authMiddleware, authorizeRoles('customer', 'admin'), reviewController.deleteReview);

module.exports = router;
