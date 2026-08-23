const { Category, SubCategory, User } = require('../models');
const { slugify, slugifyUnique } = require('../utils/slugify');

const withSeller = [{ model: User, as: 'seller', attributes: ['id', 'name', 'email'] }];
const withSubCategories = [{ model: SubCategory, as: 'subCategories' }];

exports.fetchCategories = async (req, res) => {
  try {
    // Public listing: the platform's admin-managed category tree.
    const where = {};
    if (req.query.sellerId) {
      where.sellerId = req.query.sellerId;
    }

    const categories = await Category.findAll({
      where,
      include: [...withSeller, ...withSubCategories]
    });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.fetchCategoryById = async (req, res) => {
  try {
    const category = await Category.findOne({
      where: { id: req.params.id },
      include: [...withSeller, ...withSubCategories]
    });
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addCategory = async (req, res) => {
  try {
    const { name, description, status } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    let slug = slugify(name);
    if (await Category.findOne({ where: { slug } })) {
      slug = slugifyUnique(name);
    }

    const category = await Category.create({ name, slug, description, status, sellerId: null });

    const categoryResponse = await Category.findByPk(category.id, { include: withSeller });
    res.status(201).json(categoryResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const { name, description, status } = req.body;
    const category = await Category.findByPk(req.params.id);

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    if (name && name !== category.name) {
      let slug = slugify(name);
      if (await Category.findOne({ where: { slug, id: { [require('sequelize').Op.ne]: category.id } } })) {
        slug = slugifyUnique(name);
      }
      category.name = name;
      category.slug = slug;
    }
    if (description !== undefined) category.description = description;
    if (status) category.status = status;

    await category.save();

    const categoryResponse = await Category.findByPk(category.id, { include: withSeller });
    res.json(categoryResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    await category.destroy();
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
