'use strict';
const bcrypt = require('bcryptjs');

// Demo accounts for local development. Seller/customer password: Password123!
// Admins use their own individually assigned passwords (see below).
module.exports = {
  async up(queryInterface, Sequelize) {
    const roles = await queryInterface.sequelize.query(
      `SELECT id, name FROM Roles WHERE name IN ('admin', 'seller', 'customer')`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );
    const roleId = Object.fromEntries(roles.map(r => [r.name, r.id]));
    const hashedPassword = await bcrypt.hash('Password123!', 10);
    const adminPassword1 = await bcrypt.hash('Pass@1234', 10);
    const adminPassword2 = await bcrypt.hash('Priyanka@2002', 10);
    const now = new Date();

    await queryInterface.bulkInsert('Users', [
      {
        name: 'Gaurav Birari',
        email: 'gauravbirari07@gmail.com',
        phone: null,
        password: adminPassword1,
        roleId: roleId.admin,
        status: 'active',
        createdAt: now,
        updatedAt: now
      },
      {
        name: 'Priyanka Bhoi',
        email: 'pgbhoi07@gmail.com',
        phone: null,
        password: adminPassword2,
        roleId: roleId.admin,
        status: 'active',
        createdAt: now,
        updatedAt: now
      },
      {
        name: 'Resin Studio',
        email: 'seller1@craftzone.test',
        phone: '9000000001',
        password: hashedPassword,
        roleId: roleId.seller,
        status: 'active',
        createdAt: now,
        updatedAt: now
      },
      {
        name: 'BloomCraft Hoodies',
        email: 'seller2@craftzone.test',
        phone: '9000000002',
        password: hashedPassword,
        roleId: roleId.seller,
        status: 'active',
        createdAt: now,
        updatedAt: now
      },
      {
        name: 'Demo Customer',
        email: 'customer@craftzone.test',
        phone: '9000000003',
        password: hashedPassword,
        roleId: roleId.customer,
        status: 'active',
        createdAt: now,
        updatedAt: now
      }
    ], {});

    const users = await queryInterface.sequelize.query(
      `SELECT id, email FROM Users WHERE email IN ('seller1@craftzone.test', 'seller2@craftzone.test')`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );
    const userId = Object.fromEntries(users.map(u => [u.email, u.id]));

    await queryInterface.bulkInsert('SellerProfiles', [
      {
        userId: userId['seller1@craftzone.test'],
        storeName: 'Resin Studio',
        storeDescription: 'Handmade resin keychains, phone covers, and frames.',
        upiId: 'resinstudio@upi',
        qrImageUrl: null,
        gstNumber: null,
        isApproved: true,
        createdAt: now,
        updatedAt: now
      },
      {
        userId: userId['seller2@craftzone.test'],
        storeName: 'BloomCraft Hoodies',
        storeDescription: 'Pipe-cleaner floral art on custom hoodies.',
        upiId: 'bloomcrafthoodies@upi',
        qrImageUrl: null,
        gstNumber: null,
        isApproved: true,
        createdAt: now,
        updatedAt: now
      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('SellerProfiles', null, {});
    await queryInterface.bulkDelete('Users', null, {});
  }
};
