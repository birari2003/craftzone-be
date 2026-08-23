module.exports = (sequelize, DataTypes) => {
  const CartItem = sequelize.define('CartItem', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    cartId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'Carts', key: 'id' }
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
    quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    priceSnapshot: { type: DataTypes.DECIMAL(10, 2), allowNull: false }
  }, {
    tableName: 'CartItems',
    timestamps: true
  });

  CartItem.associate = (models) => {
    CartItem.belongsTo(models.Cart, { foreignKey: 'cartId', as: 'cart' });
    CartItem.belongsTo(models.Product, { foreignKey: 'productId', as: 'product' });
    CartItem.belongsTo(models.ProductVariant, { foreignKey: 'productVariantId', as: 'variant' });
  };

  return CartItem;
};
