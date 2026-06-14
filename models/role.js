module.exports = (sequelize, DataTypes) => {
  const Role = sequelize.define('Role', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.ENUM('admin', 'super admin'),
      allowNull: false,
      unique: true
    }
  }, {
    tableName: 'Roles',
    timestamps: true
  });

  Role.associate = (models) => {
    Role.hasMany(models.Admin, { foreignKey: 'roleId', as: 'admins' });
  };

  return Role;
};
