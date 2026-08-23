module.exports = (sequelize, DataTypes) => {
  const ShippingServiceableArea = sequelize.define('ShippingServiceableArea', {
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
    state: { type: DataTypes.STRING, allowNull: false },
    // null pincode means the whole state is serviceable
    pincode: { type: DataTypes.STRING, allowNull: true }
  }, {
    tableName: 'ShippingServiceableAreas',
    timestamps: true
  });

  ShippingServiceableArea.associate = (models) => {
    ShippingServiceableArea.belongsTo(models.User, { foreignKey: 'sellerId', as: 'seller' });
  };

  return ShippingServiceableArea;
};
