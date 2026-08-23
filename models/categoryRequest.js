module.exports = (sequelize, DataTypes) => {
  const CategoryRequest = sequelize.define('CategoryRequest', {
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
    categoryName: { type: DataTypes.STRING, allowNull: false },
    note: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected'),
      allowNull: false,
      defaultValue: 'pending'
    },
    adminNote: { type: DataTypes.TEXT, allowNull: true },
    resolvedCategoryId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'Categories', key: 'id' }
    }
  }, {
    tableName: 'CategoryRequests',
    timestamps: true
  });

  CategoryRequest.associate = (models) => {
    CategoryRequest.belongsTo(models.User, { foreignKey: 'sellerId', as: 'seller' });
    CategoryRequest.belongsTo(models.Category, { foreignKey: 'resolvedCategoryId', as: 'resolvedCategory' });
  };

  return CategoryRequest;
};
