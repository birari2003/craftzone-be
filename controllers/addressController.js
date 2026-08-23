const { Address } = require('../models');

exports.fetchAddresses = async (req, res) => {
  try {
    const addresses = await Address.findAll({
      where: { userId: req.user.id },
      order: [['isDefault', 'DESC'], ['createdAt', 'DESC']]
    });
    res.json(addresses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addAddress = async (req, res) => {
  try {
    const { fullName, phone, line1, line2, city, state, pincode, isDefault } = req.body;
    if (!fullName || !phone || !line1 || !city || !state || !pincode) {
      return res.status(400).json({ error: 'fullName, phone, line1, city, state, and pincode are required' });
    }

    const userId = req.user.id;
    const existingCount = await Address.count({ where: { userId } });
    const shouldBeDefault = isDefault === true || isDefault === 'true' || existingCount === 0;

    if (shouldBeDefault) {
      await Address.update({ isDefault: false }, { where: { userId } });
    }

    const address = await Address.create({
      userId, fullName, phone, line1, line2, city, state, pincode, isDefault: shouldBeDefault
    });

    res.status(201).json(address);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateAddress = async (req, res) => {
  try {
    const address = await Address.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!address) {
      return res.status(404).json({ error: 'Address not found' });
    }

    const { fullName, phone, line1, line2, city, state, pincode, isDefault } = req.body;
    if (fullName) address.fullName = fullName;
    if (phone) address.phone = phone;
    if (line1) address.line1 = line1;
    if (line2 !== undefined) address.line2 = line2;
    if (city) address.city = city;
    if (state) address.state = state;
    if (pincode) address.pincode = pincode;

    if (isDefault === true || isDefault === 'true') {
      await Address.update({ isDefault: false }, { where: { userId: req.user.id } });
      address.isDefault = true;
    }

    await address.save();
    res.json(address);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteAddress = async (req, res) => {
  try {
    const address = await Address.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!address) {
      return res.status(404).json({ error: 'Address not found' });
    }

    const wasDefault = address.isDefault;
    await address.destroy();

    if (wasDefault) {
      const next = await Address.findOne({ where: { userId: req.user.id }, order: [['createdAt', 'DESC']] });
      if (next) {
        next.isDefault = true;
        await next.save();
      }
    }

    res.json({ message: 'Address deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
