module.exports = (sequelize, DataTypes) => {
  const Product = sequelize.define('Product', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    sellerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'Users', key: 'id' }
    },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'Categories', key: 'id' }
    },
    subCategoryId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'SubCategories', key: 'id' }
    },
    name: { type: DataTypes.STRING, allowNull: false },
    slug: { type: DataTypes.STRING, allowNull: false, unique: true },
    sku: { type: DataTypes.STRING, allowNull: true, unique: true },
    productCode: { type: DataTypes.STRING, allowNull: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    highlights: { type: DataTypes.JSON, allowNull: true },
    specifications: { type: DataTypes.JSON, allowNull: true },
    tags: { type: DataTypes.JSON, allowNull: true },
    basePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    discountPercent: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    discountedPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    isOnOffer: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    offerStartAt: { type: DataTypes.DATE, allowNull: true },
    offerEndAt: { type: DataTypes.DATE, allowNull: true },
    couponCode: { type: DataTypes.STRING, allowNull: true },
    stockQuantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 10 },
    isFeatured: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    isNewArrival: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    isBestSeller: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    isTrending: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    productStatus: {
      type: DataTypes.ENUM('draft', 'active', 'inactive', 'out_of_stock'),
      allowNull: false,
      defaultValue: 'draft'
    },
    deliveryTimeDays: { type: DataTypes.INTEGER, allowNull: true },
    freeShipping: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    shippingCharge: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    cashOnDeliveryAvailable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    returnAvailable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    returnWindowDays: { type: DataTypes.INTEGER, allowNull: true },
    hsnCode: { type: DataTypes.STRING, allowNull: true },
    gstRatePercent: { type: DataTypes.DECIMAL(5, 2), allowNull: true }
  }, {
    tableName: 'Products',
    timestamps: true
  });

  Product.associate = (models) => {
    Product.belongsTo(models.User, { foreignKey: 'sellerId', as: 'seller' });
    Product.belongsTo(models.Category, { foreignKey: 'categoryId', as: 'category' });
    Product.belongsTo(models.SubCategory, { foreignKey: 'subCategoryId', as: 'subCategory' });
    Product.hasMany(models.ProductImage, { foreignKey: 'productId', as: 'images' });
    Product.hasMany(models.ProductVariant, { foreignKey: 'productId', as: 'variants' });
  };

  return Product;
};
