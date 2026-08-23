const { User, Role, SellerProfile } = require('../models');

// Admin: list all users (optionally filter by role)
exports.fetchUsers = async (req, res) => {
  try {
    const where = {};
    if (req.query.role) {
      const role = await Role.findOne({ where: { name: req.query.role } });
      if (!role) return res.json([]);
      where.roleId = role.id;
    }

    const users = await User.findAll({
      where,
      attributes: { exclude: ['password'] },
      include: [
        { model: Role, as: 'role', attributes: ['id', 'name'] },
        { model: SellerProfile, as: 'sellerProfile' }
      ]
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin or self: fetch a single user
exports.fetchUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [
        { model: Role, as: 'role', attributes: ['id', 'name'] },
        { model: SellerProfile, as: 'sellerProfile' }
      ]
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin or self: update a user's own profile fields
exports.updateUser = async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (email && email.trim().toLowerCase() !== user.email) {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = await User.findOne({ where: { email: normalizedEmail } });
      if (existing) {
        return res.status(400).json({ error: 'Email already in use' });
      }
      user.email = normalizedEmail;
    }

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;

    await user.save();

    const userResponse = await User.findByPk(user.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }]
    });
    res.json(userResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: suspend/reactivate a user
exports.updateUserStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ error: "status must be 'active' or 'suspended'" });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.status = status;
    await user.save();
    res.json({ message: `User ${status}`, id: user.id, status: user.status });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin: delete a user
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    await user.destroy();
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
