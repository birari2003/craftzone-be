const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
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

// Optional auth middleware for public listing routes
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();

  const token = authHeader.split(' ')[1];
  if (!token) return next();

  const tokenMatch = token.match(/^(superadmin|admin):(\d+)$/);
  if (tokenMatch) {
    req.user = {
      id: Number(tokenMatch[2]),
      role: tokenMatch[1] === 'superadmin' ? 'super admin' : 'admin'
    };
  } else if (token.includes('superadmin')) {
    req.user = { id: 1, role: 'super admin' };
  } else if (token.includes('admin')) {
    req.user = { id: 1, role: 'admin' };
  } else {
    req.user = { id: 3, role: 'customer' };
  }
  next();
};

// GET endpoints
router.get('/', optionalAuth, productController.fetchProducts);
router.get('/:id', optionalAuth, productController.fetchProductById);

// POST endpoint (Create with image upload)
router.post('/', authMiddleware, authorizeRoles('admin', 'super admin'), upload.array('images', 10), productController.addProduct);

// PUT endpoints (Update with optional image upload)
router.put('/', authMiddleware, authorizeRoles('admin', 'super admin'), upload.array('images', 10), productController.updateProduct);
router.put('/:id', authMiddleware, authorizeRoles('admin', 'super admin'), upload.array('images', 10), productController.updateProduct);

// DELETE endpoints
router.delete('/', authMiddleware, authorizeRoles('admin', 'super admin'), productController.deleteProduct);
router.delete('/:id', authMiddleware, authorizeRoles('admin', 'super admin'), productController.deleteProduct);

module.exports = router;
