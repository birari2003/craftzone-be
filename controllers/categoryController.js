const { Category, Admin } = require('../models');

exports.fetchCategories = async (req, res) => {
  try {
    const adminId = req.user?.id;
    if (!adminId) {
      return res.status(400).json({ error: 'Logged-in admin is required' });
    }

    const categories = await Category.findAll({
      where: { adminId },
      include: [{ model: Admin, as: 'admin', attributes: ['id', 'name', 'email'] }]
    });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.fetchCategoryById = async (req, res) => {
  try {
    const adminId = req.user?.id;
    if (!adminId) {
      return res.status(400).json({ error: 'Logged-in admin is required' });
    }

    const category = await Category.findOne({
      where: { id: req.params.id, adminId },
      include: [{ model: Admin, as: 'admin', attributes: ['id', 'name', 'email'] }]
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
    const adminId = req.user?.id;

    if (!name || !adminId) {
      return res.status(400).json({ error: 'Name and logged-in admin are required' });
    }

    const admin = await Admin.findByPk(adminId);
    if (!admin) {
      return res.status(400).json({ error: 'Invalid adminId. Admin does not exist' });
    }

    const category = await Category.create({ name, description, status, adminId });

    const categoryResponse = await Category.findByPk(category.id, {
      include: [{ model: Admin, as: 'admin', attributes: ['id', 'name', 'email'] }]
    });

    res.status(201).json(categoryResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const { name, description, status } = req.body;
    const adminId = req.user?.id;
    const category = await Category.findOne({ where: { id: req.params.id, adminId } });

    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    if (!adminId) {
      return res.status(400).json({ error: 'Logged-in admin is required' });
    }

    const admin = await Admin.findByPk(adminId);
    if (!admin) {
      return res.status(400).json({ error: 'Invalid logged-in admin' });
    }
    category.adminId = adminId;

    if (name) category.name = name;
    if (description !== undefined) category.description = description;
    if (status) category.status = status;

    await category.save();

    const categoryResponse = await Category.findByPk(category.id, {
      include: [{ model: Admin, as: 'admin', attributes: ['id', 'name', 'email'] }]
    });

    res.json(categoryResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const adminId = req.user?.id;
    if (!adminId) {
      return res.status(400).json({ error: 'Logged-in admin is required' });
    }

    const category = await Category.findOne({ where: { id: req.params.id, adminId } });
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    await category.destroy();
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
