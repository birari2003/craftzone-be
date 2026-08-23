const { ShippingServiceableArea } = require('../models');

const isServiceable = async (sellerId, state, pincode) => {
  const anyRule = await ShippingServiceableArea.findOne({ where: { sellerId } });
  // A seller with no configured rules is treated as shipping everywhere,
  // so existing sellers aren't accidentally blocked before they set this up.
  if (!anyRule) return true;

  const stateMatch = await ShippingServiceableArea.findOne({ where: { sellerId, state, pincode: null } });
  if (stateMatch) return true;

  if (pincode) {
    const pincodeMatch = await ShippingServiceableArea.findOne({ where: { sellerId, state, pincode } });
    if (pincodeMatch) return true;
  }

  return false;
};

exports.isServiceable = isServiceable;

exports.fetchAreasForSeller = async (req, res) => {
  try {
    const sellerId = req.params.sellerId;
    const areas = await ShippingServiceableArea.findAll({ where: { sellerId }, order: [['state', 'ASC']] });
    res.json(areas);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.fetchMyAreas = async (req, res) => {
  try {
    const areas = await ShippingServiceableArea.findAll({
      where: { sellerId: req.user.id },
      order: [['state', 'ASC']]
    });
    res.json(areas);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.addArea = async (req, res) => {
  try {
    const { state, pincode } = req.body;
    if (!state) {
      return res.status(400).json({ error: 'state is required' });
    }

    const existing = await ShippingServiceableArea.findOne({
      where: { sellerId: req.user.id, state, pincode: pincode || null }
    });
    if (existing) {
      return res.status(400).json({ error: 'This area is already added' });
    }

    const area = await ShippingServiceableArea.create({
      sellerId: req.user.id,
      state,
      pincode: pincode || null
    });
    res.status(201).json(area);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteArea = async (req, res) => {
  try {
    const area = await ShippingServiceableArea.findOne({ where: { id: req.params.id, sellerId: req.user.id } });
    if (!area) {
      return res.status(404).json({ error: 'Shipping area not found' });
    }
    await area.destroy();
    res.json({ message: 'Shipping area removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.checkServiceability = async (req, res) => {
  try {
    const { sellerId, state, pincode } = req.body;
    if (!sellerId || !state) {
      return res.status(400).json({ error: 'sellerId and state are required' });
    }
    const serviceable = await isServiceable(sellerId, state, pincode);
    res.json({ serviceable });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
