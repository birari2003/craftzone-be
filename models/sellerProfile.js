module.exports = (sequelize, DataTypes) => {
  const SellerProfile = sequelize.define('SellerProfile', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    storeName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    storeDescription: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    upiId: {
      type: DataTypes.STRING,
      allowNull: true
    },
    qrImageUrl: {
      type: DataTypes.STRING,
      allowNull: true
    },
    gstNumber: {
      type: DataTypes.STRING,
      allowNull: true
    },
    isApproved: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  }, {
    tableName: 'SellerProfiles',
    timestamps: true
  });

  SellerProfile.associate = (models) => {
    SellerProfile.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  return SellerProfile;
};
