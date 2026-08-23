const { Cart, CartItem, Product, ProductVariant, ProductImage, User } = require('../models');

const cartInclude = [{
  model: CartItem,
  as: 'items',
  include: [
    {
      model: Product,
      as: 'product',
      attributes: ['id', 'name', 'slug', 'basePrice', 'discountedPrice', 'isOnOffer', 'stockQuantity', 'productStatus', 'sellerId'],
      include: [
        { model: ProductImage, as: 'images', separate: true, order: [['sortOrder', 'ASC']], limit: 1 },
        { model: User, as: 'seller', attributes: ['id', 'name'] }
      ]
    },
    { model: ProductVariant, as: 'variant' }
  ]
}];

const getOrCreateCart = async (userId) => {
  const [cart] = await Cart.findOrCreate({ where: { userId } });
  return cart;
};

const unitPrice = (product, variant) => {
  const base = product.isOnOffer && product.discountedPrice ? Number(product.discountedPrice) : Number(product.basePrice);
  return base + (variant ? Number(variant.priceDelta) : 0);
};

const withTotals = (cart) => {
  const cartJson = cart.toJSON();
  cartJson.items = cartJson.items.map(item => ({
    ...item,
    lineTotal: Number((Number(item.priceSnapshot) * item.quantity).toFixed(2))
  }));
  cartJson.subtotal = Number(cartJson.items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
  return cartJson;
};

exports.fetchCart = async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    const fullCart = await Cart.findByPk(cart.id, { include: cartInclude });
    res.json(withTotals(fullCart));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addItem = async (req, res) => {
  try {
    const { productId, productVariantId, quantity } = req.body;
    const qty = quantity ? Number(quantity) : 1;

    if (!productId || qty < 1) {
      return res.status(400).json({ error: 'productId and a quantity of at least 1 are required' });
    }

    const product = await Product.findOne({ where: { id: productId, productStatus: 'active' } });
    if (!product) {
      return res.status(404).json({ error: 'Product not found or unavailable' });
    }

    let variant = null;
    if (productVariantId) {
      variant = await ProductVariant.findOne({ where: { id: productVariantId, productId, isActive: true } });
      if (!variant) {
        return res.status(404).json({ error: 'Selected variant not found or unavailable' });
      }
    }

    const availableStock = variant ? variant.stockQuantity : product.stockQuantity;

    const cart = await getOrCreateCart(req.user.id);
    let item = await CartItem.findOne({
      where: { cartId: cart.id, productId, productVariantId: productVariantId || null }
    });

    const newQuantity = (item ? item.quantity : 0) + qty;
    if (newQuantity > availableStock) {
      return res.status(400).json({ error: `Only ${availableStock} in stock` });
    }

    const price = unitPrice(product, variant);
    if (item) {
      item.quantity = newQuantity;
      item.priceSnapshot = price;
      await item.save();
    } else {
      item = await CartItem.create({
        cartId: cart.id,
        productId,
        productVariantId: productVariantId || null,
        quantity: qty,
        priceSnapshot: price
      });
    }

    const fullCart = await Cart.findByPk(cart.id, { include: cartInclude });
    res.status(201).json(withTotals(fullCart));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateItem = async (req, res) => {
  try {
    const { quantity } = req.body;
    const qty = Number(quantity);
    if (!qty || qty < 1) {
      return res.status(400).json({ error: 'quantity must be at least 1 (use DELETE to remove an item)' });
    }

    const cart = await getOrCreateCart(req.user.id);
    const item = await CartItem.findOne({
      where: { id: req.params.id, cartId: cart.id },
      include: [{ model: Product, as: 'product' }, { model: ProductVariant, as: 'variant' }]
    });
    if (!item) {
      return res.status(404).json({ error: 'Cart item not found' });
    }

    const availableStock = item.variant ? item.variant.stockQuantity : item.product.stockQuantity;
    if (qty > availableStock) {
      return res.status(400).json({ error: `Only ${availableStock} in stock` });
    }

    item.quantity = qty;
    await item.save();

    const fullCart = await Cart.findByPk(cart.id, { include: cartInclude });
    res.json(withTotals(fullCart));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.removeItem = async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    const item = await CartItem.findOne({ where: { id: req.params.id, cartId: cart.id } });
    if (!item) {
      return res.status(404).json({ error: 'Cart item not found' });
    }
    await item.destroy();

    const fullCart = await Cart.findByPk(cart.id, { include: cartInclude });
    res.json(withTotals(fullCart));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.clearCart = async (req, res) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    await CartItem.destroy({ where: { cartId: cart.id } });
    res.json({ message: 'Cart cleared' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
