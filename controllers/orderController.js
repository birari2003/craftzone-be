const {
  Order, OrderItem, Payment, Cart, CartItem, Product, ProductVariant, ProductImage,
  Address, User, sequelize
} = require('../models');
const { isServiceable } = require('./shippingAreaController');
const { findApplicableCoupon, computeDiscount } = require('./couponController');
const { Coupon } = require('../models');

const orderInclude = [
  { model: OrderItem, as: 'items' },
  { model: Payment, as: 'payment' },
  { model: User, as: 'customer', attributes: ['id', 'name', 'email', 'phone'] },
  { model: User, as: 'seller', attributes: ['id', 'name', 'email'] }
];

const generateOrderNumber = (sellerId) => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `CZ-${date}-${sellerId}-${rand}`;
};

// Forward-only status transitions allowed via PUT /:id/status.
// 'payment_confirmed' is only reachable through the payment-confirm endpoint, not set directly here.
const NEXT_STATUS = {
  cod: { placed: 'processing', processing: 'shipped', shipped: 'delivered' },
  online: { payment_confirmed: 'processing', processing: 'shipped', shipped: 'delivered' }
};

// Create one order per seller from the customer's current cart.
exports.createOrders = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const customerId = req.user.id;
    const { addressId, paymentMethod, couponCode } = req.body;

    if (!addressId || !['online', 'cod'].includes(paymentMethod)) {
      await t.rollback();
      return res.status(400).json({ error: 'addressId and a valid paymentMethod (online|cod) are required' });
    }

    const address = await Address.findOne({ where: { id: addressId, userId: customerId }, transaction: t });
    if (!address) {
      await t.rollback();
      return res.status(404).json({ error: 'Address not found' });
    }

    const cart = await Cart.findOne({ where: { userId: customerId }, transaction: t });
    const cartItems = cart
      ? await CartItem.findAll({
          where: { cartId: cart.id },
          include: [
            { model: Product, as: 'product' },
            { model: ProductVariant, as: 'variant' }
          ],
          transaction: t
        })
      : [];

    if (cartItems.length === 0) {
      await t.rollback();
      return res.status(400).json({ error: 'Your cart is empty' });
    }

    // Group by seller
    const groups = new Map();
    for (const item of cartItems) {
      const sellerId = item.product.sellerId;
      if (!groups.has(sellerId)) groups.set(sellerId, []);
      groups.get(sellerId).push(item);
    }

    // Validate serviceability + stock for every group before creating anything
    for (const [sellerId, items] of groups) {
      const serviceable = await isServiceable(sellerId, address.state, address.pincode);
      if (!serviceable) {
        await t.rollback();
        const productName = items[0].product.name;
        return res.status(400).json({
          error: `"${productName}" and other items from this seller can't be shipped to ${address.state} (${address.pincode}). Remove them from your cart or choose a different address.`
        });
      }

      for (const item of items) {
        const available = item.variant ? item.variant.stockQuantity : item.product.stockQuantity;
        if (item.quantity > available) {
          await t.rollback();
          return res.status(400).json({ error: `Only ${available} of "${item.product.name}" in stock` });
        }
      }
    }

    const createdOrders = [];

    for (const [sellerId, items] of groups) {
      const subtotal = items.reduce((sum, item) => sum + Number(item.priceSnapshot) * item.quantity, 0);

      const shippingProductIds = new Set();
      let shippingCharge = 0;
      for (const item of items) {
        if (!item.product.freeShipping && !shippingProductIds.has(item.product.id)) {
          shippingProductIds.add(item.product.id);
          shippingCharge += Number(item.product.shippingCharge || 0);
        }
      }

      let discountAmount = 0;
      let matchedCoupon = null;
      if (couponCode) {
        const { coupon } = await findApplicableCoupon(couponCode, sellerId, subtotal);
        if (coupon) {
          matchedCoupon = coupon;
          discountAmount = computeDiscount(coupon, subtotal);
        }
        // A coupon that doesn't apply to this particular seller's group (e.g. seller-scoped
        // to a different seller, or below that group's minOrderAmount) is silently skipped for
        // this order rather than failing the whole checkout — it may still apply to another group.
      }

      const totalAmount = Number((subtotal + shippingCharge - discountAmount).toFixed(2));

      const order = await Order.create({
        orderNumber: generateOrderNumber(sellerId),
        customerId,
        sellerId,
        addressId: address.id,
        shipFullName: address.fullName,
        shipPhone: address.phone,
        shipLine1: address.line1,
        shipLine2: address.line2,
        shipCity: address.city,
        shipState: address.state,
        shipPincode: address.pincode,
        subtotal: Number(subtotal.toFixed(2)),
        shippingCharge: Number(shippingCharge.toFixed(2)),
        discountAmount,
        totalAmount,
        paymentMethod,
        orderStatus: 'placed',
        placedAt: new Date()
      }, { transaction: t });

      if (matchedCoupon) {
        await matchedCoupon.increment('timesUsed', { by: 1, transaction: t });
      }

      for (const item of items) {
        await OrderItem.create({
          orderId: order.id,
          productId: item.product.id,
          productVariantId: item.variant ? item.variant.id : null,
          productNameSnapshot: item.product.name,
          variantValueSnapshot: item.variant ? item.variant.variantValue : null,
          priceSnapshot: item.priceSnapshot,
          quantity: item.quantity,
          lineTotal: Number((Number(item.priceSnapshot) * item.quantity).toFixed(2))
        }, { transaction: t });

        if (item.variant) {
          await item.variant.decrement('stockQuantity', { by: item.quantity, transaction: t });
        } else {
          await item.product.decrement('stockQuantity', { by: item.quantity, transaction: t });
        }
      }

      await Payment.create({
        orderId: order.id,
        method: paymentMethod,
        status: 'pending'
      }, { transaction: t });

      createdOrders.push(order.id);
    }

    await CartItem.destroy({ where: { cartId: cart.id }, transaction: t });

    await t.commit();

    const fullOrders = await Order.findAll({ where: { id: createdOrders }, include: orderInclude });
    res.status(201).json(fullOrders);
  } catch (error) {
    await t.rollback();
    res.status(500).json({ error: error.message });
  }
};

// GET /api/orders — role-based: customer sees their own, seller sees their own, admin sees all
exports.fetchOrders = async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'customer') where.customerId = req.user.id;
    else if (req.user.role === 'seller') where.sellerId = req.user.id;
    // admin: no filter, sees all

    if (req.query.status) where.orderStatus = req.query.status;

    const orders = await Order.findAll({ where, include: orderInclude, order: [['createdAt', 'DESC']] });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const canAccessOrder = (order, user) => {
  if (user.role === 'admin') return true;
  if (user.role === 'customer') return order.customerId === user.id;
  if (user.role === 'seller') return order.sellerId === user.id;
  return false;
};

exports.fetchOrderById = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, { include: orderInclude });
    if (!order || !canAccessOrder(order, req.user)) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findOne({ where: { id: req.params.id, sellerId: req.user.id } });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const allowedNext = NEXT_STATUS[order.paymentMethod][order.orderStatus];
    if (!allowedNext || status !== allowedNext) {
      return res.status(400).json({
        error: `Cannot move order from '${order.orderStatus}' to '${status}'. Next allowed status: ${allowedNext || 'none'}.`
      });
    }

    order.orderStatus = status;
    await order.save();

    const fullOrder = await Order.findByPk(order.id, { include: orderInclude });
    res.json(fullOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.cancelOrder = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findByPk(req.params.id);
    if (!order || !canAccessOrder(order, req.user)) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (!['placed', 'payment_confirmed'].includes(order.orderStatus)) {
      return res.status(400).json({ error: `Order can no longer be cancelled (status: ${order.orderStatus})` });
    }

    order.orderStatus = 'cancelled';
    order.cancelReason = reason || null;
    await order.save();

    const fullOrder = await Order.findByPk(order.id, { include: orderInclude });
    res.json(fullOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Customer uploads payment proof for an 'online' order (compulsory screenshot)
exports.submitPayment = async (req, res) => {
  try {
    const order = await Order.findOne({
      where: { id: req.params.id, customerId: req.user.id },
      include: [{ model: Payment, as: 'payment' }]
    });
    if (!order) {
      if (req.file) require('fs').unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Order not found' });
    }
    if (order.paymentMethod !== 'online') {
      if (req.file) require('fs').unlinkSync(req.file.path);
      return res.status(400).json({ error: 'This order does not require a payment screenshot (COD)' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'A payment screenshot is required' });
    }

    const payment = order.payment;
    payment.screenshotUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    payment.status = 'submitted';
    payment.sellerNote = null;
    await payment.save();

    res.json(payment);
  } catch (error) {
    if (req.file) { try { require('fs').unlinkSync(req.file.path); } catch (e) {} }
    res.status(500).json({ error: error.message });
  }
};

// Seller reviews an uploaded screenshot
exports.reviewPayment = async (req, res) => {
  try {
    const { action, sellerNote } = req.body;
    if (!['confirm', 'reject'].includes(action)) {
      return res.status(400).json({ error: "action must be 'confirm' or 'reject'" });
    }

    const order = await Order.findOne({
      where: { id: req.params.id, sellerId: req.user.id },
      include: [{ model: Payment, as: 'payment' }]
    });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (order.payment.status !== 'submitted') {
      return res.status(400).json({ error: `Payment is not awaiting review (status: ${order.payment.status})` });
    }

    if (action === 'confirm') {
      order.payment.status = 'confirmed';
      order.payment.confirmedAt = new Date();
      order.orderStatus = 'payment_confirmed';
    } else {
      order.payment.status = 'rejected';
    }
    order.payment.sellerNote = sellerNote || null;

    await order.payment.save();
    await order.save();

    const fullOrder = await Order.findByPk(order.id, { include: orderInclude });
    res.json(fullOrder);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
