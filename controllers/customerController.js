const { Customer } = require('../models');
const bcrypt = require('bcryptjs');

// Fetch all Customers
exports.fetchCustomers = async (req, res) => {
  try {
    const customers = await Customer.findAll({
      attributes: { exclude: ['password'] }
    });
    res.json(customers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Fetch Customer by ID
exports.fetchCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id, {
      attributes: { exclude: ['password'] }
    });
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    res.json(customer);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Add Customer
exports.addCustomer = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Check if email already exists
    const existingCustomer = await Customer.findOne({ where: { email } });
    if (existingCustomer) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newCustomer = await Customer.create({
      name,
      email,
      phone,
      password: hashedPassword
    });

    const customerResponse = await Customer.findByPk(newCustomer.id, {
      attributes: { exclude: ['password'] }
    });

    res.status(201).json(customerResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update Customer
exports.updateCustomer = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const customer = await Customer.findByPk(req.params.id);

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    if (email && email !== customer.email) {
      const existingCustomer = await Customer.findOne({ where: { email } });
      if (existingCustomer) {
        return res.status(400).json({ error: 'Email already in use' });
      }
      customer.email = email;
    }

    if (name) customer.name = name;
    if (phone !== undefined) customer.phone = phone;
    if (password) {
      customer.password = await bcrypt.hash(password, 10);
    }

    await customer.save();

    const customerResponse = await Customer.findByPk(customer.id, {
      attributes: { exclude: ['password'] }
    });

    res.json(customerResponse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete Customer
exports.deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    await customer.destroy();
    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
