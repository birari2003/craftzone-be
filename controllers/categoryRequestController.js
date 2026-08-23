const { CategoryRequest, Category, User } = require('../models');
const { slugify, slugifyUnique } = require('../utils/slugify');

const withSeller = [{ model: User, as: 'seller', attributes: ['id', 'name', 'email'] }];
const withResolvedCategory = [{ model: Category, as: 'resolvedCategory' }];

exports.createRequest = async (req, res) => {
  try {
    const { categoryName, note } = req.body;
    if (!categoryName) {
      return res.status(400).json({ error: 'categoryName is required' });
    }

    const request = await CategoryRequest.create({
      sellerId: req.user.id,
      categoryName,
      note
    });

    const response = await CategoryRequest.findByPk(request.id, { include: withSeller });
    res.status(201).json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.fetchRequests = async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'seller') where.sellerId = req.user.id;
    // admin: no filter, sees all

    const requests = await CategoryRequest.findAll({
      where,
      include: [...withSeller, ...withResolvedCategory],
      order: [['createdAt', 'DESC']]
    });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.resolveRequest = async (req, res) => {
  try {
    const { action, adminNote } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: "action must be 'approve' or 'reject'" });
    }

    const request = await CategoryRequest.findByPk(req.params.id);
    if (!request) {
      return res.status(404).json({ error: 'Category request not found' });
    }
    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Request already resolved' });
    }

    if (action === 'reject') {
      request.status = 'rejected';
      request.adminNote = adminNote || null;
      await request.save();
    } else {
      let slug = slugify(request.categoryName);
      if (await Category.findOne({ where: { slug } })) {
        slug = slugifyUnique(request.categoryName);
      }
      const category = await Category.create({ name: request.categoryName, slug, sellerId: null });

      request.status = 'approved';
      request.adminNote = adminNote || null;
      request.resolvedCategoryId = category.id;
      await request.save();
    }

    const response = await CategoryRequest.findByPk(request.id, {
      include: [...withSeller, ...withResolvedCategory]
    });
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
