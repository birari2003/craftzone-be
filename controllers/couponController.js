const { Coupon } = require('../models');
const { Op } = require('sequelize');

const computeDiscount = (coupon, orderAmount) => {
  let discount = coupon.discountType === 'percent'
    ? orderAmount * (Number(coupon.discountValue) / 100)
    : Number(coupon.discountValue);

  if (coupon.discountType === 'percent' && coupon.maxDiscountAmount) {
    discount = Math.min(discount, Number(coupon.maxDiscountAmount));
  }
  return Number(Math.min(discount, orderAmount).toFixed(2));
};
exports.computeDiscount = computeDiscount;

// Finds a usable coupon for this code + seller (sellerId null on the coupon means platform-wide,
// so it applies to every seller's order group) + order amount. Returns null if not applicable.
const findApplicableCoupon = async (code, sellerId, orderAmount) => {
  const coupon = await Coupon.findOne({
    where: {
      code: code.trim().toUpperCase(),
      isActive: true,
      [Op.or]: [{ sellerId: null }, { sellerId }]
    }
  });
  if (!coupon) return { coupon: null, error: 'Invalid or inactive coupon code' };

  const now = new Date();
  if (coupon.validFrom && now < coupon.validFrom) return { coupon: null, error: 'Coupon is not active yet' };
  if (coupon.validTo && now > coupon.validTo) return { coupon: null, error: 'Coupon has expired' };
  if (coupon.usageLimit && coupon.timesUsed >= coupon.usageLimit) return { coupon: null, error: 'Coupon usage limit reached' };
  if (coupon.minOrderAmount && orderAmount < Number(coupon.minOrderAmount)) {
    return { coupon: null, error: `Minimum order amount for this coupon is ₹${coupon.minOrderAmount}` };
  }

  return { coupon, error: null };
};
exports.findApplicableCoupon = findApplicableCoupon;

exports.validateCoupon = async (req, res) => {
  try {
    const { code, sellerId, orderAmount } = req.query;
    if (!code || !sellerId || !orderAmount) {
      return res.status(400).json({ error: 'code, sellerId, and orderAmount are required' });
    }

    const { coupon, error } = await findApplicableCoupon(code, Number(sellerId), Number(orderAmount));
    if (!coupon) {
      return res.status(400).json({ error });
    }

    const discountAmount = computeDiscount(coupon, Number(orderAmount));
    res.json({ valid: true, discountAmount, coupon: { code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.fetchCoupons = async (req, res) => {
  try {
    const where = req.user.role === 'admin' ? {} : { sellerId: req.user.id };
    const coupons = await Coupon.findAll({ where, order: [['createdAt', 'DESC']] });
    res.json(coupons);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addCoupon = async (req, res) => {
  try {
    const { code, discountType, discountValue, minOrderAmount, maxDiscountAmount, validFrom, validTo, usageLimit } = req.body;
    if (!code || !discountType || !discountValue) {
      return res.status(400).json({ error: 'code, discountType, and discountValue are required' });
    }

    const sellerId = req.user.role === 'admin' ? null : req.user.id;

    const coupon = await Coupon.create({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue,
      minOrderAmount: minOrderAmount || null,
      maxDiscountAmount: maxDiscountAmount || null,
      validFrom: validFrom || null,
      validTo: validTo || null,
      usageLimit: usageLimit || null,
      sellerId,
      isActive: true
    });
    res.status(201).json(coupon);
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'This coupon code already exists' });
    }
    res.status(500).json({ error: error.message });
  }
};

exports.updateCoupon = async (req, res) => {
  try {
    const where = req.user.role === 'admin'
      ? { id: req.params.id }
      : { id: req.params.id, sellerId: req.user.id };
    const coupon = await Coupon.findOne({ where });
    if (!coupon) {
      return res.status(404).json({ error: 'Coupon not found' });
    }

    const fields = ['discountType', 'discountValue', 'minOrderAmount', 'maxDiscountAmount', 'validFrom', 'validTo', 'usageLimit', 'isActive'];
    fields.forEach(field => {
      if (req.body[field] !== undefined) coupon[field] = req.body[field];
    });

    await coupon.save();
    res.json(coupon);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    const where = req.user.role === 'admin'
      ? { id: req.params.id }
      : { id: req.params.id, sellerId: req.user.id };
    const coupon = await Coupon.findOne({ where });
    if (!coupon) {
      return res.status(404).json({ error: 'Coupon not found' });
    }
    await coupon.destroy();
    res.json({ message: 'Coupon deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
