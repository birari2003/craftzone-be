'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.dropTable('Products');

    await queryInterface.createTable('Products', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      sellerId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      categoryId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'Categories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      subCategoryId: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'SubCategories', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      name: { type: Sequelize.STRING, allowNull: false },
      slug: { type: Sequelize.STRING, allowNull: false, unique: true },
      sku: { type: Sequelize.STRING, allowNull: true, unique: true },
      productCode: { type: Sequelize.STRING, allowNull: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      highlights: { type: Sequelize.JSON, allowNull: true },
      specifications: { type: Sequelize.JSON, allowNull: true },
      tags: { type: Sequelize.JSON, allowNull: true },
      basePrice: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      discountPercent: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      discountedPrice: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      isOnOffer: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      offerStartAt: { type: Sequelize.DATE, allowNull: true },
      offerEndAt: { type: Sequelize.DATE, allowNull: true },
      couponCode: { type: Sequelize.STRING, allowNull: true },
      stockQuantity: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 10 },
      isFeatured: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      isNewArrival: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      isBestSeller: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      isTrending: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      productStatus: {
        type: Sequelize.ENUM('draft', 'active', 'inactive', 'out_of_stock'),
        allowNull: false,
        defaultValue: 'draft'
      },
      deliveryTimeDays: { type: Sequelize.INTEGER, allowNull: true },
      freeShipping: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      shippingCharge: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      cashOnDeliveryAvailable: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      returnAvailable: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      returnWindowDays: { type: Sequelize.INTEGER, allowNull: true },
      hsnCode: { type: Sequelize.STRING, allowNull: true },
      gstRatePercent: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE }
    });

    await queryInterface.createTable('ProductImages', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      imageUrl: { type: Sequelize.STRING, allowNull: false },
      isPrimary: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      sortOrder: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE }
    });

    await queryInterface.createTable('ProductVariants', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Products', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      variantType: { type: Sequelize.STRING, allowNull: false },
      variantValue: { type: Sequelize.STRING, allowNull: false },
      sku: { type: Sequelize.STRING, allowNull: true, unique: true },
      stockQuantity: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      priceDelta: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      isActive: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('ProductVariants');
    await queryInterface.dropTable('ProductImages');
    await queryInterface.dropTable('Products');
  }
};
