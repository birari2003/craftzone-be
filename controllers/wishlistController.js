const { Wishlist, Product, ProductImage, User } = require('../models');

exports.fetchWishlist = async (req, res) => {
  try {
    const items = await Wishlist.findAll({
      where: { userId: req.user.id },
      include: [{
        model: Product,
        as: 'product',
        include: [
          { model: ProductImage, as: 'images', separate: true, order: [['sortOrder', 'ASC']], limit: 1 },
          { model: User, as: 'seller', attributes: ['id', 'name'] }
        ]
      }],
      order: [['createdAt', 'DESC']]
    });
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;
    if (!productId) {
      return res.status(400).json({ error: 'productId is required' });
    }

    const [item, created] = await Wishlist.findOrCreate({
      where: { userId: req.user.id, productId }
    });
    res.status(created ? 201 : 200).json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.removeFromWishlist = async (req, res) => {
  try {
    const item = await Wishlist.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!item) {
      return res.status(404).json({ error: 'Wishlist item not found' });
    }
    await item.destroy();
    res.json({ message: 'Removed from wishlist' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
