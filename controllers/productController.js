const { Product, Category, SubCategory, User, ProductImage, ProductVariant, SellerProfile, sequelize } = require('../models');
const { Op } = require('sequelize');
const fs = require('fs');
const path = require('path');
const { slugify, slugifyUnique } = require('../utils/slugify');

const fullInclude = [
  { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
  { model: SubCategory, as: 'subCategory', attributes: ['id', 'name', 'slug'] },
  { model: User, as: 'seller', attributes: ['id', 'name', 'email', 'phone'] },
  { model: ProductImage, as: 'images', separate: true, order: [['sortOrder', 'ASC']] },
  { model: ProductVariant, as: 'variants' }
];

const parseJsonField = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch (e) {
    return fallback;
  }
};

const parseBoolean = (value, fallback = false) => {
  if (value === undefined) return fallback;
  return value === true || value === 'true';
};

const deleteUploadedFiles = (files) => {
  if (!files) return;
  files.forEach(f => {
    try { fs.unlinkSync(f.path); } catch (e) { /* already gone */ }
  });
};

const deleteImageFile = (imageUrl) => {
  try {
    const filename = imageUrl.split('/').pop();
    const filePath = path.join(__dirname, '../uploads', filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (err) {
    console.error('Failed to delete image file:', err);
  }
};

// Get products — public browsing (craftzone-fe), filterable
exports.fetchProducts = async (req, res) => {
  try {
    const {
      sellerId, categoryId, subCategoryId, search,
      minPrice, maxPrice, isFeatured, isNewArrival, isBestSeller, isTrending,
      isOnOffer, freeShipping, inStock,
      page, limit
    } = req.query;

    const where = { productStatus: 'active' };
    if (sellerId) where.sellerId = sellerId;
    if (categoryId) where.categoryId = categoryId;
    if (subCategoryId) where.subCategoryId = subCategoryId;
    if (isFeatured === 'true') where.isFeatured = true;
    if (isNewArrival === 'true') where.isNewArrival = true;
    if (isBestSeller === 'true') where.isBestSeller = true;
    if (isTrending === 'true') where.isTrending = true;
    if (isOnOffer === 'true') where.isOnOffer = true;
    if (freeShipping === 'true') where.freeShipping = true;
    if (inStock === 'true') where.stockQuantity = { [Op.gt]: 0 };
    if (search) where.name = { [Op.like]: `%${search}%` };
    if (minPrice || maxPrice) {
      where.basePrice = {};
      if (minPrice) where.basePrice[Op.gte] = Number(minPrice);
      if (maxPrice) where.basePrice[Op.lte] = Number(maxPrice);
    }

    const pageNum = Math.max(Number(page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(limit) || 24, 1), 100);

    const { rows, count } = await Product.findAndCountAll({
      where,
      include: fullInclude,
      distinct: true,
      limit: pageSize,
      offset: (pageNum - 1) * pageSize,
      order: [['createdAt', 'DESC']]
    });

    res.json({
      products: rows,
      pagination: { page: pageNum, limit: pageSize, total: count, totalPages: Math.ceil(count / pageSize) }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Seller: list only the logged-in seller's own products, any status
exports.fetchMyProducts = async (req, res) => {
  try {
    const products = await Product.findAll({
      where: { sellerId: req.user.id },
      include: fullInclude,
      order: [['createdAt', 'DESC']]
    });
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get single product by ID or slug — public (PDP)
exports.fetchProductById = async (req, res) => {
  try {
    const identifier = req.params.id || req.query.id;
    if (!identifier) {
      return res.status(400).json({ error: 'Product id or slug is required' });
    }

    const where = /^\d+$/.test(identifier) ? { id: identifier } : { slug: identifier };
    const product = await Product.findOne({ where, include: fullInclude });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Add product (seller only) — accepts nested images (multer) + variants (JSON array in body)
// Sellers must finish store setup — a name, description, UPI ID, and QR code
// (all shown to customers at checkout/on the storefront) — before they can list
// anything for sale.
const assertStoreSetupComplete = async (sellerId) => {
  const profile = await SellerProfile.findOne({ where: { userId: sellerId } });
  const missing = [];
  if (!profile?.storeName) missing.push('store name');
  if (!profile?.storeDescription) missing.push('store description');
  if (!profile?.upiId) missing.push('UPI ID');
  if (!profile?.qrImageUrl) missing.push('payment QR code');
  return missing;
};

exports.addProduct = async (req, res) => {
  const missingSetup = await assertStoreSetupComplete(req.user.id);
  if (missingSetup.length > 0) {
    deleteUploadedFiles(req.files);
    return res.status(403).json({
      error: `Finish your store settings before adding products — missing: ${missingSetup.join(', ')}.`,
      missingSetup
    });
  }

  const t = await sequelize.transaction();
  try {
    const sellerId = req.user.id;
    const {
      name, description, basePrice, categoryId, subCategoryId, sku, productCode,
      discountPercent, isOnOffer, offerStartAt, offerEndAt, couponCode, stockQuantity,
      isFeatured, isNewArrival, isBestSeller, isTrending, productStatus,
      deliveryTimeDays, freeShipping, shippingCharge, cashOnDeliveryAvailable,
      returnAvailable, returnWindowDays, hsnCode, gstRatePercent, primaryImageIndex
    } = req.body;

    if (!name || !basePrice || Number(basePrice) <= 0 || !description || !categoryId || !req.files || req.files.length === 0) {
      await t.rollback();
      deleteUploadedFiles(req.files);
      return res.status(400).json({
        error: 'Product name, description, category, a base price above ₹0, and at least one image are required'
      });
    }

    let slug = slugify(name);
    if (await Product.findOne({ where: { slug } })) {
      slug = slugifyUnique(name);
    }

    const discountPct = discountPercent ? Number(discountPercent) : null;
    const discountedPrice = discountPct ? Number((Number(basePrice) * (1 - discountPct / 100)).toFixed(2)) : null;

    const product = await Product.create({
      sellerId,
      categoryId: categoryId ? Number(categoryId) : null,
      subCategoryId: subCategoryId ? Number(subCategoryId) : null,
      name,
      slug,
      sku: sku || null,
      productCode: productCode || null,
      description,
      highlights: parseJsonField(req.body.highlights, []),
      specifications: parseJsonField(req.body.specifications, {}),
      tags: parseJsonField(req.body.tags, []),
      basePrice: Number(basePrice),
      discountPercent: discountPct,
      discountedPrice,
      isOnOffer: parseBoolean(isOnOffer),
      offerStartAt: offerStartAt || null,
      offerEndAt: offerEndAt || null,
      couponCode: couponCode || null,
      stockQuantity: stockQuantity !== undefined ? Number(stockQuantity) : 10,
      isFeatured: parseBoolean(isFeatured),
      isNewArrival: parseBoolean(isNewArrival),
      isBestSeller: parseBoolean(isBestSeller),
      isTrending: parseBoolean(isTrending),
      productStatus: productStatus || 'draft',
      deliveryTimeDays: deliveryTimeDays ? Number(deliveryTimeDays) : null,
      freeShipping: parseBoolean(freeShipping),
      shippingCharge: shippingCharge ? Number(shippingCharge) : null,
      cashOnDeliveryAvailable: parseBoolean(cashOnDeliveryAvailable, true),
      returnAvailable: parseBoolean(returnAvailable),
      returnWindowDays: returnWindowDays ? Number(returnWindowDays) : null,
      hsnCode: hsnCode || null,
      gstRatePercent: gstRatePercent ? Number(gstRatePercent) : null
    }, { transaction: t });

    if (req.files && req.files.length > 0) {
      const primaryIdx = primaryImageIndex !== undefined ? Number(primaryImageIndex) : 0;
      const imageRows = req.files.map((file, idx) => ({
        productId: product.id,
        imageUrl: `${req.protocol}://${req.get('host')}/uploads/${file.filename}`,
        isPrimary: idx === primaryIdx,
        sortOrder: idx
      }));
      await ProductImage.bulkCreate(imageRows, { transaction: t });
    }

    const variants = parseJsonField(req.body.variants, []);
    if (Array.isArray(variants) && variants.length > 0) {
      const variantRows = variants.map(v => ({
        productId: product.id,
        variantType: v.variantType,
        variantValue: v.variantValue,
        sku: v.sku || null,
        stockQuantity: v.stockQuantity !== undefined ? Number(v.stockQuantity) : 0,
        priceDelta: v.priceDelta !== undefined ? Number(v.priceDelta) : 0,
        isActive: v.isActive !== undefined ? Boolean(v.isActive) : true
      }));
      await ProductVariant.bulkCreate(variantRows, { transaction: t });
    }

    await t.commit();

    const responseProduct = await Product.findByPk(product.id, { include: fullInclude });
    res.status(201).json(responseProduct);
  } catch (error) {
    await t.rollback();
    deleteUploadedFiles(req.files);
    res.status(500).json({ error: error.message });
  }
};

// Update product (seller only, own products)
exports.updateProduct = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const sellerId = req.user.id;
    const productId = req.params.id || req.query.id;

    if (!productId) {
      await t.rollback();
      deleteUploadedFiles(req.files);
      return res.status(400).json({ error: 'Product ID is required' });
    }

    const product = await Product.findOne({ where: { id: productId, sellerId }, transaction: t });
    if (!product) {
      await t.rollback();
      deleteUploadedFiles(req.files);
      return res.status(404).json({ error: 'Product not found' });
    }

    const {
      name, description, basePrice, categoryId, subCategoryId, sku, productCode,
      discountPercent, isOnOffer, offerStartAt, offerEndAt, couponCode, stockQuantity,
      isFeatured, isNewArrival, isBestSeller, isTrending, productStatus,
      deliveryTimeDays, freeShipping, shippingCharge, cashOnDeliveryAvailable,
      returnAvailable, returnWindowDays, hsnCode, gstRatePercent
    } = req.body;

    if (description !== undefined && !description.trim()) {
      await t.rollback();
      deleteUploadedFiles(req.files);
      return res.status(400).json({ error: 'Description cannot be cleared — it is required' });
    }
    if (categoryId !== undefined && !categoryId) {
      await t.rollback();
      deleteUploadedFiles(req.files);
      return res.status(400).json({ error: 'Category cannot be cleared — it is required' });
    }
    if (basePrice !== undefined && Number(basePrice) <= 0) {
      await t.rollback();
      deleteUploadedFiles(req.files);
      return res.status(400).json({ error: 'Base price must be greater than ₹0' });
    }
    if (req.body.keepImageIds !== undefined) {
      const keepCount = parseJsonField(req.body.keepImageIds, []).length;
      const newCount = req.files ? req.files.length : 0;
      if (keepCount + newCount === 0) {
        await t.rollback();
        deleteUploadedFiles(req.files);
        return res.status(400).json({ error: 'At least one product image is required' });
      }
    }

    if (name && name !== product.name) {
      let slug = slugify(name);
      if (await Product.findOne({ where: { slug, id: { [Op.ne]: product.id } } })) {
        slug = slugifyUnique(name);
      }
      product.name = name;
      product.slug = slug;
    }
    if (description !== undefined) product.description = description;
    if (basePrice !== undefined) product.basePrice = Number(basePrice);
    if (categoryId !== undefined) product.categoryId = categoryId ? Number(categoryId) : null;
    if (subCategoryId !== undefined) product.subCategoryId = subCategoryId ? Number(subCategoryId) : null;
    if (sku !== undefined) product.sku = sku || null;
    if (productCode !== undefined) product.productCode = productCode || null;
    if (req.body.highlights !== undefined) product.highlights = parseJsonField(req.body.highlights, product.highlights);
    if (req.body.specifications !== undefined) product.specifications = parseJsonField(req.body.specifications, product.specifications);
    if (req.body.tags !== undefined) product.tags = parseJsonField(req.body.tags, product.tags);
    if (discountPercent !== undefined) {
      const discountPct = discountPercent ? Number(discountPercent) : null;
      product.discountPercent = discountPct;
      product.discountedPrice = discountPct
        ? Number((Number(product.basePrice) * (1 - discountPct / 100)).toFixed(2))
        : null;
    }
    if (isOnOffer !== undefined) product.isOnOffer = parseBoolean(isOnOffer);
    if (offerStartAt !== undefined) product.offerStartAt = offerStartAt || null;
    if (offerEndAt !== undefined) product.offerEndAt = offerEndAt || null;
    if (couponCode !== undefined) product.couponCode = couponCode || null;
    if (stockQuantity !== undefined) product.stockQuantity = Number(stockQuantity);
    if (isFeatured !== undefined) product.isFeatured = parseBoolean(isFeatured);
    if (isNewArrival !== undefined) product.isNewArrival = parseBoolean(isNewArrival);
    if (isBestSeller !== undefined) product.isBestSeller = parseBoolean(isBestSeller);
    if (isTrending !== undefined) product.isTrending = parseBoolean(isTrending);
    if (productStatus !== undefined) product.productStatus = productStatus;
    if (deliveryTimeDays !== undefined) product.deliveryTimeDays = deliveryTimeDays ? Number(deliveryTimeDays) : null;
    if (freeShipping !== undefined) product.freeShipping = parseBoolean(freeShipping);
    if (shippingCharge !== undefined) product.shippingCharge = shippingCharge ? Number(shippingCharge) : null;
    if (cashOnDeliveryAvailable !== undefined) product.cashOnDeliveryAvailable = parseBoolean(cashOnDeliveryAvailable, true);
    if (returnAvailable !== undefined) product.returnAvailable = parseBoolean(returnAvailable);
    if (returnWindowDays !== undefined) product.returnWindowDays = returnWindowDays ? Number(returnWindowDays) : null;
    if (hsnCode !== undefined) product.hsnCode = hsnCode || null;
    if (gstRatePercent !== undefined) product.gstRatePercent = gstRatePercent ? Number(gstRatePercent) : null;

    await product.save({ transaction: t });

    // Images: keep the ids listed in keepImageIds, delete the rest, append new uploads
    if (req.body.keepImageIds !== undefined || (req.files && req.files.length > 0)) {
      const keepIds = parseJsonField(req.body.keepImageIds, []).map(Number);
      const existingImages = await ProductImage.findAll({ where: { productId: product.id }, transaction: t });

      const toRemove = existingImages.filter(img => !keepIds.includes(img.id));
      for (const img of toRemove) {
        deleteImageFile(img.imageUrl);
        await img.destroy({ transaction: t });
      }

      let createdImages = [];
      if (req.files && req.files.length > 0) {
        const startOrder = keepIds.length;
        const primaryNewIdx = req.body.primaryImageIndex !== undefined ? Number(req.body.primaryImageIndex) : null;
        const newRows = req.files.map((file, idx) => ({
          productId: product.id,
          imageUrl: `${req.protocol}://${req.get('host')}/uploads/${file.filename}`,
          isPrimary: primaryNewIdx !== null && idx === primaryNewIdx,
          sortOrder: startOrder + idx
        }));
        createdImages = await ProductImage.bulkCreate(newRows, { transaction: t });
      }

      if (req.body.primaryImageId) {
        await ProductImage.update({ isPrimary: false }, { where: { productId: product.id }, transaction: t });
        await ProductImage.update(
          { isPrimary: true },
          { where: { id: Number(req.body.primaryImageId), productId: product.id }, transaction: t }
        );
      } else if (createdImages.some(img => img.isPrimary)) {
        // A newly uploaded image was chosen as primary — clear the flag on any
        // previously-kept image so only one image stays primary.
        await ProductImage.update(
          { isPrimary: false },
          { where: { productId: product.id, id: { [Op.notIn]: createdImages.map(img => img.id) } }, transaction: t }
        );
      }

      // Safety net: if nothing ended up primary (e.g. the primary image was
      // removed and no replacement was explicitly chosen), promote the first
      // remaining image so the product never ends up with no primary image.
      const remainingImages = await ProductImage.findAll({ where: { productId: product.id }, order: [['sortOrder', 'ASC']], transaction: t });
      if (remainingImages.length > 0 && !remainingImages.some(img => img.isPrimary)) {
        await remainingImages[0].update({ isPrimary: true }, { transaction: t });
      }
    }

    // Variants: full replace — entries with an id are updated, without id are created,
    // any existing variant not present in the payload is removed.
    if (req.body.variants !== undefined) {
      const variants = parseJsonField(req.body.variants, []);
      const existingVariants = await ProductVariant.findAll({ where: { productId: product.id }, transaction: t });
      const payloadIds = variants.filter(v => v.id).map(v => Number(v.id));

      for (const existing of existingVariants) {
        if (!payloadIds.includes(existing.id)) {
          await existing.destroy({ transaction: t });
        }
      }

      for (const v of variants) {
        const data = {
          variantType: v.variantType,
          variantValue: v.variantValue,
          sku: v.sku || null,
          stockQuantity: v.stockQuantity !== undefined ? Number(v.stockQuantity) : 0,
          priceDelta: v.priceDelta !== undefined ? Number(v.priceDelta) : 0,
          isActive: v.isActive !== undefined ? Boolean(v.isActive) : true
        };
        if (v.id) {
          await ProductVariant.update(data, { where: { id: Number(v.id), productId: product.id }, transaction: t });
        } else {
          await ProductVariant.create({ ...data, productId: product.id }, { transaction: t });
        }
      }
    }

    await t.commit();

    const responseProduct = await Product.findByPk(product.id, { include: fullInclude });
    res.json(responseProduct);
  } catch (error) {
    await t.rollback();
    deleteUploadedFiles(req.files);
    res.status(500).json({ error: error.message });
  }
};

// Delete product (seller only, own products)
exports.deleteProduct = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const productId = req.params.id || req.query.id;

    if (!productId) {
      return res.status(400).json({ error: 'Product ID is required' });
    }

    const product = await Product.findOne({
      where: { id: productId, sellerId },
      include: [{ model: ProductImage, as: 'images' }]
    });
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    product.images.forEach(img => deleteImageFile(img.imageUrl));
    await product.destroy();
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
