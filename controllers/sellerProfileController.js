const { SellerProfile, User } = require('../models');
const fs = require('fs');
const path = require('path');

exports.fetchBySellerId = async (req, res) => {
  try {
    const profile = await SellerProfile.findOne({
      where: { userId: req.params.sellerId },
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email'] }]
    });
    if (!profile) {
      return res.status(404).json({ error: 'Seller profile not found' });
    }
    res.json(profile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateMyProfile = async (req, res) => {
  try {
    const profile = await SellerProfile.findOne({ where: { userId: req.user.id } });
    if (!profile) {
      return res.status(404).json({ error: 'Seller profile not found' });
    }

    const { storeName, storeDescription, upiId, gstNumber } = req.body;
    if (storeName) profile.storeName = storeName;
    if (storeDescription !== undefined) profile.storeDescription = storeDescription;
    if (upiId !== undefined) profile.upiId = upiId;
    if (gstNumber !== undefined) profile.gstNumber = gstNumber;

    if (req.file) {
      if (profile.qrImageUrl) {
        try {
          const oldFilename = profile.qrImageUrl.split('/').pop();
          const oldPath = path.join(__dirname, '../uploads', oldFilename);
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        } catch (err) {
          console.error('Failed to delete old QR image:', err);
        }
      }
      profile.qrImageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    }

    await profile.save();
    res.json(profile);
  } catch (error) {
    if (req.file) { try { fs.unlinkSync(req.file.path); } catch (e) {} }
    res.status(500).json({ error: error.message });
  }
};
