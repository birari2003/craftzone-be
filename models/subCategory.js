module.exports = (sequelize, DataTypes) => {
  const SubCategory = sequelize.define('SubCategory', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Categories',
        key: 'id'
      }
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    slug: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive'),
      defaultValue: 'active',
      allowNull: false
    }
  }, {
    tableName: 'SubCategories',
    timestamps: true
  });

  SubCategory.associate = (models) => {
    SubCategory.belongsTo(models.Category, { foreignKey: 'categoryId', as: 'category' });
    SubCategory.hasMany(models.Product, { foreignKey: 'subCategoryId', as: 'products' });
  };

  return SubCategory;
};
