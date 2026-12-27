const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Product = sequelize.define(
  "Product",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: { len: { args: [2, 120], msg: "Product name must be 2–120 characters" } },
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: { min: { args: [0], msg: "Price cannot be negative" } },
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: { min: { args: [0], msg: "Stock cannot be negative" } },
    },
    categoryId: { type: DataTypes.INTEGER, allowNull: false },
  },
  {
    tableName: "products",
    timestamps: true,
    indexes: [
      { name: "idx_products_category_id", fields: ["categoryId"] },
      { name: "idx_products_name", fields: ["name"] },
    ],
  }
);

module.exports = Product;