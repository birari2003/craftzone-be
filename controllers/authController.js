const { User, Role, SellerProfile, sequelize } = require('../models');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const issueToken = (user, roleName) => {
  return jwt.sign(
    { sub: user.id, role: roleName, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const publicUser = (user, roleName, sellerProfile) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: roleName,
  status: user.status,
  sellerProfile: sellerProfile || undefined
});

// Customer self-registration
exports.register = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    const role = await Role.findOne({ where: { name: 'customer' } });
    if (!role) {
      return res.status(500).json({ error: 'Customer role is not configured' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: normalizedEmail,
      phone,
      password: hashedPassword,
      roleId: role.id
    });

    const token = issueToken(user, 'customer');
    res.status(201).json({ token, user: publicUser(user, 'customer') });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Seller self-registration (creates User + SellerProfile together)
exports.registerSeller = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { name, email, phone, password, storeName, storeDescription, upiId, gstNumber } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ where: { email: normalizedEmail }, transaction: t });
    if (existing) {
      await t.rollback();
      return res.status(400).json({ error: 'Email already in use' });
    }

    const role = await Role.findOne({ where: { name: 'seller' }, transaction: t });
    if (!role) {
      await t.rollback();
      return res.status(500).json({ error: 'Seller role is not configured' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: normalizedEmail,
      phone,
      password: hashedPassword,
      roleId: role.id
    }, { transaction: t });

    const sellerProfile = await SellerProfile.create({
      userId: user.id,
      storeName,
      storeDescription,
      upiId,
      gstNumber,
      isApproved: true
    }, { transaction: t });

    await t.commit();

    const token = issueToken(user, 'seller');
    res.status(201).json({ token, user: publicUser(user, 'seller', sellerProfile) });
  } catch (error) {
    await t.rollback();
    res.status(500).json({ error: error.message });
  }
};

// Unified login for admin / seller / customer
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      where: { email: normalizedEmail },
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }]
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'This account has been suspended' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const roleName = user.role.name;
    let sellerProfile;
    if (roleName === 'seller') {
      sellerProfile = await SellerProfile.findOne({ where: { userId: user.id } });
    }

    const token = issueToken(user, roleName);
    res.json({ token, user: publicUser(user, roleName, sellerProfile) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Current logged-in user
exports.me = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }]
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let sellerProfile;
    if (user.role.name === 'seller') {
      sellerProfile = await SellerProfile.findOne({ where: { userId: user.id } });
    }

    res.json(publicUser(user, user.role.name, sellerProfile));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'currentPassword and newPassword are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
