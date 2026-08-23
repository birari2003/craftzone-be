module.exports = (sequelize, DataTypes) => {
  const Payment = sequelize.define('Payment', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      references: { model: 'Orders', key: 'id' }
    },
    method: { type: DataTypes.ENUM('online', 'cod'), allowNull: false },
    status: {
      type: DataTypes.ENUM('pending', 'submitted', 'confirmed', 'rejected'),
      allowNull: false,
      defaultValue: 'pending'
    },
    screenshotUrl: { type: DataTypes.STRING, allowNull: true },
    sellerNote: { type: DataTypes.STRING, allowNull: true },
    confirmedAt: { type: DataTypes.DATE, allowNull: true }
  }, {
    tableName: 'Payments',
    timestamps: true
  });

  Payment.associate = (models) => {
    Payment.belongsTo(models.Order, { foreignKey: 'orderId', as: 'order' });
  };

  return Payment;
};
