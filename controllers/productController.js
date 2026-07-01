const { Product, Category, Admin } = require('../models');
const fs = require('fs');
const path = require('path');

// Get products
exports.fetchProducts = async (req, res) => {
  try {
    const adminId = req.user?.id;
    const whereClause = adminId ? { adminId } : {};

    const products = await Product.findAll({
      where: whereClause,
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Admin, as: 'admin', attributes: ['id', 'name', 'email'] }
      ]
    });

    // Format fields for frontend compatibility
    const formatted = products.map(p => {
      const pJson = p.toJSON();
      pJson.categories = pJson.category ? [pJson.category.name] : [];
      // Provide singular "image" field (first image) for existing table view
      pJson.image = pJson.images && pJson.images.length > 0 ? pJson.images[0] : null;
      return pJson;
    });

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get single product by ID
exports.fetchProductById = async (req, res) => {
  try {
    const adminId = req.user?.id;
    const productId = req.params.id || req.query.id;

    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required' });
    }

    const whereClause = { id: productId };
    if (adminId) {
      whereClause.adminId = adminId;
    }

    const product = await Product.findOne({
      where: whereClause,
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Admin, as: 'admin', attributes: ['id', 'name', 'email'] }
      ]
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const pJson = product.toJSON();
    pJson.categories = pJson.category ? [pJson.category.name] : [];
    pJson.image = pJson.images && pJson.images.length > 0 ? pJson.images[0] : null;
    res.json(pJson);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Add product
exports.addProduct = async (req, res) => {
  try {
    const adminId = req.user?.id;
    if (!adminId) {
      return res.status(400).json({ error: 'Logged-in admin is required' });
    }

    const { name, description, basePrice, stock, trending, categoryId } = req.body;

    if (!name || !basePrice) {
      // Clean up uploaded files if validation fails
      if (req.files && req.files.length > 0) {
        req.files.forEach(f => fs.unlinkSync(f.path));
      }
      return res.status(400).json({ error: 'Product name and base price are required' });
    }

    // Set image paths if uploaded
    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      imageUrls = req.files.map(file => `${req.protocol}://${req.get('host')}/uploads/${file.filename}`);
    }

    const product = await Product.create({
      name,
      description,
      basePrice: Number(basePrice),
      stock: stock ? Number(stock) : 10,
      trending: trending === 'true' || trending === true,
      images: imageUrls,
      categoryId: categoryId ? Number(categoryId) : null,
      adminId
    });

    const responseProduct = await Product.findByPk(product.id, {
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Admin, as: 'admin', attributes: ['id', 'name', 'email'] }
      ]
    });

    const pJson = responseProduct.toJSON();
    pJson.categories = pJson.category ? [pJson.category.name] : [];
    pJson.image = pJson.images && pJson.images.length > 0 ? pJson.images[0] : null;

    res.status(201).json(pJson);
  } catch (error) {
    if (req.files && req.files.length > 0) {
      req.files.forEach(f => {
        try { fs.unlinkSync(f.path); } catch (e) {}
      });
    }
    res.status(500).json({ error: error.message });
  }
};

// Update product
exports.updateProduct = async (req, res) => {
  try {
    const adminId = req.user?.id;
    const productId = req.params.id || req.query.id;

    if (!adminId) {
      return res.status(400).json({ error: 'Logged-in admin is required' });
    }
    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required' });
    }

    const product = await Product.findOne({ where: { id: productId, adminId } });
    if (!product) {
      if (req.files && req.files.length > 0) {
        req.files.forEach(f => fs.unlinkSync(f.path));
      }
      return res.status(404).json({ error: 'Product not found' });
    }

    const { name, description, basePrice, stock, trending, categoryId, existingImages } = req.body;

    if (name) product.name = name;
    if (description !== undefined) product.description = description;
    if (basePrice !== undefined) product.basePrice = Number(basePrice);
    if (stock !== undefined) product.stock = Number(stock);
    if (trending !== undefined) product.trending = trending === 'true' || trending === true;
    if (categoryId !== undefined) product.categoryId = categoryId ? Number(categoryId) : null;

    // Parse list of kept images sent from frontend
    let keptImages = [];
    if (existingImages) {
      try {
        keptImages = typeof existingImages === 'string' ? JSON.parse(existingImages) : existingImages;
      } catch (err) {
        keptImages = [];
      }
    } else {
      keptImages = [];
    }

    // Parse newly uploaded images
    let newImageUrls = [];
    if (req.files && req.files.length > 0) {
      newImageUrls = req.files.map(file => `${req.protocol}://${req.get('host')}/uploads/${file.filename}`);
    }

    const finalImages = [...keptImages, ...newImageUrls];

    // File garbage collection: delete old image files that were removed
    const oldImages = product.images || [];
    const removedImages = oldImages.filter(img => !finalImages.includes(img));
    removedImages.forEach(img => {
      try {
        const filename = img.split('/').pop();
        const oldFilePath = path.join(__dirname, '../uploads', filename);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      } catch (err) {
        console.error('Failed to delete old image file:', err);
      }
    });

    product.images = finalImages;
    await product.save();

    const responseProduct = await Product.findByPk(product.id, {
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Admin, as: 'admin', attributes: ['id', 'name', 'email'] }
      ]
    });

    const pJson = responseProduct.toJSON();
    pJson.categories = pJson.category ? [pJson.category.name] : [];
    pJson.image = pJson.images && pJson.images.length > 0 ? pJson.images[0] : null;

    res.json(pJson);
  } catch (error) {
    if (req.files && req.files.length > 0) {
      req.files.forEach(f => {
        try { fs.unlinkSync(f.path); } catch (e) {}
      });
    }
    res.status(500).json({ error: error.message });
  }
};

// Delete product
exports.deleteProduct = async (req, res) => {
  try {
    const adminId = req.user?.id;
    const productId = req.params.id || req.query.id;

    if (!adminId) {
      return res.status(400).json({ error: 'Logged-in admin is required' });
    }
    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required' });
    }

    const product = await Product.findOne({ where: { id: productId, adminId } });
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Delete image files from storage
    const oldImages = product.images || [];
    oldImages.forEach(img => {
      try {
        const filename = img.split('/').pop();
        const oldFilePath = path.join(__dirname, '../uploads', filename);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      } catch (err) {
        console.error('Failed to delete product image file:', err);
      }
    });

    await product.destroy();
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
