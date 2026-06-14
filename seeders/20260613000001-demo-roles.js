'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const roles = await queryInterface.sequelize.query(
      `SELECT name FROM Roles WHERE name IN ('admin', 'super admin')`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    const existingRoles = roles.map(r => r.name);
    const newRoles = [];

    if (!existingRoles.includes('admin')) {
      newRoles.push({ name: 'admin', createdAt: new Date(), updatedAt: new Date() });
    }
    if (!existingRoles.includes('super admin')) {
      newRoles.push({ name: 'super admin', createdAt: new Date(), updatedAt: new Date() });
    }

    if (newRoles.length > 0) {
      await queryInterface.bulkInsert('Roles', newRoles, {});
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Roles', null, {});
  }
};
