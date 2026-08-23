module.exports = (sequelize, DataTypes) => {
  const Category = sequelize.define('Category', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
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
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('active', 'inactive'),
      defaultValue: 'active',
      allowNull: false
    },
    sellerId: {
      // Categories are admin-managed; null = created by admin (the norm going forward).
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Users',
        key: 'id'
      }
    }
  }, {
    tableName: 'Categories',
    timestamps: true
  });

  Category.associate = (models) => {
    Category.belongsTo(models.User, { foreignKey: 'sellerId', as: 'seller' });
    Category.hasMany(models.Product, { foreignKey: 'categoryId', as: 'products' });
    Category.hasMany(models.SubCategory, { foreignKey: 'categoryId', as: 'subCategories' });
  };

  return Category;
};
