module.exports = (sequelize, DataTypes) => {
  const OrderItem = sequelize.define('OrderItem', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'Orders', key: 'id' }
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'Products', key: 'id' }
    },
    productVariantId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'ProductVariants', key: 'id' }
    },
    productNameSnapshot: { type: DataTypes.STRING, allowNull: false },
    variantValueSnapshot: { type: DataTypes.STRING, allowNull: true },
    priceSnapshot: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    lineTotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false }
  }, {
    tableName: 'OrderItems',
    timestamps: true
  });

  OrderItem.associate = (models) => {
    OrderItem.belongsTo(models.Order, { foreignKey: 'orderId', as: 'order' });
    OrderItem.belongsTo(models.Product, { foreignKey: 'productId', as: 'product' });
    OrderItem.belongsTo(models.ProductVariant, { foreignKey: 'productVariantId', as: 'variant' });
  };

  return OrderItem;
};
