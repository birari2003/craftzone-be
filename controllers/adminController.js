const { User, Role, SellerProfile } = require('../models');

exports.fetchSellers = async (req, res) => {
  try {
    const sellerRole = await Role.findOne({ where: { name: 'seller' } });
    const sellers = await User.findAll({
      where: { roleId: sellerRole.id },
      attributes: { exclude: ['password'] },
      include: [{ model: SellerProfile, as: 'sellerProfile' }],
      order: [['createdAt', 'DESC']]
    });
    res.json(sellers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.toggleSellerApproval = async (req, res) => {
  try {
    const { isApproved } = req.body;
    const profile = await SellerProfile.findOne({ where: { userId: req.params.id } });
    if (!profile) {
      return res.status(404).json({ error: 'Seller not found' });
    }
    profile.isApproved = Boolean(isApproved);
    await profile.save();
    res.json(profile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
