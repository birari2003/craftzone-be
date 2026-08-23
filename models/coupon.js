module.exports = (sequelize, DataTypes) => {
  const Coupon = sequelize.define('Coupon', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    code: { type: DataTypes.STRING, allowNull: false, unique: true },
    discountType: { type: DataTypes.ENUM('flat', 'percent'), allowNull: false },
    discountValue: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    minOrderAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    maxDiscountAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    validFrom: { type: DataTypes.DATE, allowNull: true },
    validTo: { type: DataTypes.DATE, allowNull: true },
    usageLimit: { type: DataTypes.INTEGER, allowNull: true },
    timesUsed: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    // null = platform-wide coupon, set = seller-scoped
    sellerId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'Users', key: 'id' }
    },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
  }, {
    tableName: 'Coupons',
    timestamps: true
  });

  Coupon.associate = (models) => {
    Coupon.belongsTo(models.User, { foreignKey: 'sellerId', as: 'seller' });
  };

  return Coupon;
};
