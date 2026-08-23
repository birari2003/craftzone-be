const { ProductReview, OrderItem, Order, User } = require('../models');

exports.fetchReviewsForProduct = async (req, res) => {
  try {
    const reviews = await ProductReview.findAll({
      where: { productId: req.params.id },
      include: [{ model: User, as: 'customer', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']]
    });

    const count = reviews.length;
    const averageRating = count > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(2))
      : null;

    res.json({ reviews, count, averageRating });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addReview = async (req, res) => {
  try {
    const productId = req.params.id;
    const customerId = req.user.id;
    const { rating, comment } = req.body;

    const ratingNum = Number(rating);
    if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ error: 'rating must be between 1 and 5' });
    }

    const existing = await ProductReview.findOne({ where: { productId, customerId } });
    if (existing) {
      return res.status(400).json({ error: 'You have already reviewed this product' });
    }

    // Must have a delivered order containing this product to leave a review
    const deliveredItem = await OrderItem.findOne({
      where: { productId },
      include: [{
        model: Order,
        as: 'order',
        where: { customerId, orderStatus: 'delivered' },
        attributes: ['id']
      }]
    });
    if (!deliveredItem) {
      return res.status(403).json({ error: 'You can only review products from a delivered order' });
    }

    const review = await ProductReview.create({
      productId,
      customerId,
      orderId: deliveredItem.order.id,
      rating: ratingNum,
      comment: comment || null
    });

    const fullReview = await ProductReview.findByPk(review.id, {
      include: [{ model: User, as: 'customer', attributes: ['id', 'name'] }]
    });
    res.status(201).json(fullReview);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    const review = await ProductReview.findByPk(req.params.id);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    if (req.user.role !== 'admin' && review.customerId !== req.user.id) {
      return res.status(403).json({ error: 'Access forbidden' });
    }
    await review.destroy();
    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
