const express = require('express');
const router = express.Router();
const sellerProfileController = require('../controllers/sellerProfileController');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp|gif/;
    const ok = filetypes.test(path.extname(file.originalname).toLowerCase()) && filetypes.test(file.mimetype);
    cb(ok ? null : new Error('Only image files are allowed!'), ok);
  },
  limits: { fileSize: 5 * 1024 * 1024 }
});

router.get('/:sellerId', sellerProfileController.fetchBySellerId);
router.put('/', authMiddleware, authorizeRoles('seller'), upload.single('qrImage'), sellerProfileController.updateMyProfile);

module.exports = router;
