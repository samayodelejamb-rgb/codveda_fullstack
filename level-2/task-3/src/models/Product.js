const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Product = sequelize.define(
  "Product",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: {
        notEmpty: { msg: "Product name is required" },
        len: { args: [2, 120], msg: "Product name must be 2–120 characters" },
      },
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        isDecimal: { msg: "Price must be a valid number" },
        min: { args: [0], msg: "Price cannot be negative" },
      },
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        isInt: { msg: "Stock must be a whole number" },
        min: { args: [0], msg: "Stock cannot be negative" },
      },
    },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: { msg: "categoryId must be an integer" },
      },
    },
  },
  {
    tableName: "products",
    timestamps: true,
    indexes: [
      { name: "idx_products_category_id", fields: ["categoryId"] },
      { name: "idx_products_name", fields: ["name"] },
      { name: "idx_products_price", fields: ["price"] },
    ],
  }
);

module.exports = Product;