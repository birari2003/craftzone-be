module.exports = (sequelize, DataTypes) => {
  const ProductReview = sequelize.define('ProductReview', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'Products', key: 'id' }
    },
    customerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'Users', key: 'id' }
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'Orders', key: 'id' }
    },
    rating: { type: DataTypes.INTEGER, allowNull: false },
    comment: { type: DataTypes.TEXT, allowNull: true }
  }, {
    tableName: 'ProductReviews',
    timestamps: true
  });

  ProductReview.associate = (models) => {
    ProductReview.belongsTo(models.Product, { foreignKey: 'productId', as: 'product' });
    ProductReview.belongsTo(models.User, { foreignKey: 'customerId', as: 'customer' });
    ProductReview.belongsTo(models.Order, { foreignKey: 'orderId', as: 'order' });
  };

  return ProductReview;
};
