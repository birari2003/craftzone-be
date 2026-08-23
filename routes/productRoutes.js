const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const reviewController = require('../controllers/reviewController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(dir)){
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp|gif/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed!'));
  },
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// GET endpoints (public)
router.get('/', productController.fetchProducts);
router.get('/mine', authMiddleware, authorizeRoles('seller'), productController.fetchMyProducts);
router.get('/:id', productController.fetchProductById);
router.get('/:id/reviews', reviewController.fetchReviewsForProduct);
router.post('/:id/reviews', authMiddleware, authorizeRoles('customer'), reviewController.addReview);

// POST endpoint (Create with image upload) — seller only
router.post('/', authMiddleware, authorizeRoles('seller'), upload.array('images', 10), productController.addProduct);

// PUT endpoints (Update with optional image upload) — seller only
router.put('/', authMiddleware, authorizeRoles('seller'), upload.array('images', 10), productController.updateProduct);
router.put('/:id', authMiddleware, authorizeRoles('seller'), upload.array('images', 10), productController.updateProduct);

// DELETE endpoints — seller only
router.delete('/', authMiddleware, authorizeRoles('seller'), productController.deleteProduct);
router.delete('/:id', authMiddleware, authorizeRoles('seller'), productController.deleteProduct);

module.exports = router;
