const { Admin, Role } = require('../models');
const bcrypt = require('bcryptjs');

// Login Admin
exports.loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const admin = await Admin.findOne({
      where: { email: email.trim().toLowerCase() },
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }]
    });

    if (!admin) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    const isPasswordValid = await bcrypt.compare(password, admin.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    const roleName = admin.role?.name || 'admin';
    const tokenRole = roleName === 'super admin' ? 'superadmin' : 'admin';

    res.json({
      token: `${tokenRole}:${admin.id}`,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        role: admin.role
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Fetch all Admins
exports.fetchAdmins = async (req, res) => {
  try {
    const admins = await Admin.findAll({
      attributes: { exclude: ['password'] },
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }]
    });
    res.json(admins);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Fetch Admin by ID
exports.fetchAdminById = async (req, res) => {
  try {
    const admin = await Admin.findByPk(req.params.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }]
    });
    if (!admin) {
      return res.status(404).json({ error: 'Admin not found' });
    }
    res.json(admin);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Add Admin
exports.addAdmin = async (req, res) => {
  try {
    const { name, email, phone, password, roleId } = req.body;

    // Check if role exists
    const role = await Role.findByPk(roleId);
    if (!role) {
      return res.status(400).json({ error: 'Invalid roleId. Role does not exist' });
    }

    // Check if email already exists
    const existingAdmin = await Admin.findOne({ where: { email } });
    if (existingAdmin) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newAdmin = await Admin.create({
      name,
      email,
      phone,
      password: hashedPassword,
      roleId
    });

    const adminResponse = await Admin.findByPk(newAdmin.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }]
    });

    res.status(201).json(adminResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update Admin
exports.updateAdmin = async (req, res) => {
  try {
    const { name, email, phone, password, roleId } = req.body;
    const admin = await Admin.findByPk(req.params.id);

    if (!admin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    if (roleId) {
      const role = await Role.findByPk(roleId);
      if (!role) {
        return res.status(400).json({ error: 'Invalid roleId. Role does not exist' });
      }
      admin.roleId = roleId;
    }

    if (email && email !== admin.email) {
      const existingAdmin = await Admin.findOne({ where: { email } });
      if (existingAdmin) {
        return res.status(400).json({ error: 'Email already in use' });
      }
      admin.email = email;
    }

    if (name) admin.name = name;
    if (phone !== undefined) admin.phone = phone;
    if (password) {
      admin.password = await bcrypt.hash(password, 10);
    }

    await admin.save();

    const adminResponse = await Admin.findByPk(admin.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }]
    });

    res.json(adminResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete Admin
exports.deleteAdmin = async (req, res) => {
  try {
    const admin = await Admin.findByPk(req.params.id);
    if (!admin) {
      return res.status(404).json({ error: 'Admin not found' });
    }

    await admin.destroy();
    res.json({ message: 'Admin deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
