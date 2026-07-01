module.exports = (sequelize, DataTypes) => {
  const Product = sequelize.define('Product', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    basePrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 10
    },
    trending: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false
    },
    images: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const rawValue = this.getDataValue('images');
        try {
          return rawValue ? JSON.parse(rawValue) : [];
        } catch (e) {
          return rawValue ? [rawValue] : [];
        }
      },
      set(val) {
        this.setDataValue('images', val ? JSON.stringify(val) : null);
      }
    },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Categories',
        key: 'id'
      }
    },
    adminId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Admins',
        key: 'id'
      }
    }
  }, {
    tableName: 'Products',
    timestamps: true
  });

  Product.associate = (models) => {
    Product.belongsTo(models.Admin, { foreignKey: 'adminId', as: 'admin' });
    Product.belongsTo(models.Category, { foreignKey: 'categoryId', as: 'category' });
  };

  return Product;
};
