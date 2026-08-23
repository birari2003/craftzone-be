module.exports = (sequelize, DataTypes) => {
  const Order = sequelize.define('Order', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    orderNumber: { type: DataTypes.STRING, allowNull: false, unique: true },
    customerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'Users', key: 'id' }
    },
    sellerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'Users', key: 'id' }
    },
    addressId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'Addresses', key: 'id' }
    },
    shipFullName: { type: DataTypes.STRING, allowNull: false },
    shipPhone: { type: DataTypes.STRING, allowNull: false },
    shipLine1: { type: DataTypes.STRING, allowNull: false },
    shipLine2: { type: DataTypes.STRING, allowNull: true },
    shipCity: { type: DataTypes.STRING, allowNull: false },
    shipState: { type: DataTypes.STRING, allowNull: false },
    shipPincode: { type: DataTypes.STRING, allowNull: false },
    subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    shippingCharge: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    discountAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    paymentMethod: { type: DataTypes.ENUM('online', 'cod'), allowNull: false },
    orderStatus: {
      type: DataTypes.ENUM('placed', 'payment_confirmed', 'processing', 'shipped', 'delivered', 'cancelled'),
      allowNull: false,
      defaultValue: 'placed'
    },
    cancelReason: { type: DataTypes.STRING, allowNull: true },
    placedAt: { type: DataTypes.DATE, allowNull: false }
  }, {
    tableName: 'Orders',
    timestamps: true
  });

  Order.associate = (models) => {
    Order.belongsTo(models.User, { foreignKey: 'customerId', as: 'customer' });
    Order.belongsTo(models.User, { foreignKey: 'sellerId', as: 'seller' });
    Order.belongsTo(models.Address, { foreignKey: 'addressId', as: 'address' });
    Order.hasMany(models.OrderItem, { foreignKey: 'orderId', as: 'items' });
    Order.hasOne(models.Payment, { foreignKey: 'orderId', as: 'payment' });
  };

  return Order;
};
