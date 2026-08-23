const { SubCategory, Category } = require('../models');
const { slugify, slugifyUnique } = require('../utils/slugify');

exports.fetchSubCategories = async (req, res) => {
  try {
    const where = {};
    if (req.query.categoryId) where.categoryId = req.query.categoryId;

    const subCategories = await SubCategory.findAll({
      where,
      include: [{ model: Category, as: 'category', attributes: ['id', 'name', 'sellerId'] }]
    });
    res.json(subCategories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.fetchSubCategoryById = async (req, res) => {
  try {
    const subCategory = await SubCategory.findByPk(req.params.id, {
      include: [{ model: Category, as: 'category', attributes: ['id', 'name', 'sellerId'] }]
    });
    if (!subCategory) {
      return res.status(404).json({ error: 'Subcategory not found' });
    }
    res.json(subCategory);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addSubCategory = async (req, res) => {
  try {
    const { categoryId, name, status } = req.body;

    if (!categoryId || !name) {
      return res.status(400).json({ error: 'categoryId and name are required' });
    }

    const category = await Category.findByPk(categoryId);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    let slug = slugify(name);
    if (await SubCategory.findOne({ where: { slug } })) {
      slug = slugifyUnique(name);
    }

    const subCategory = await SubCategory.create({ categoryId, name, slug, status });
    res.status(201).json(subCategory);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateSubCategory = async (req, res) => {
  try {
    const { name, status } = req.body;

    const subCategory = await SubCategory.findByPk(req.params.id, {
      include: [{ model: Category, as: 'category' }]
    });
    if (!subCategory) {
      return res.status(404).json({ error: 'Subcategory not found' });
    }

    if (name && name !== subCategory.name) {
      let slug = slugify(name);
      if (await SubCategory.findOne({ where: { slug, id: { [require('sequelize').Op.ne]: subCategory.id } } })) {
        slug = slugifyUnique(name);
      }
      subCategory.name = name;
      subCategory.slug = slug;
    }
    if (status) subCategory.status = status;

    await subCategory.save();
    res.json(subCategory);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteSubCategory = async (req, res) => {
  try {
    const subCategory = await SubCategory.findByPk(req.params.id, {
      include: [{ model: Category, as: 'category' }]
    });
    if (!subCategory) {
      return res.status(404).json({ error: 'Subcategory not found' });
    }

    await subCategory.destroy();
    res.json({ message: 'Subcategory deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
