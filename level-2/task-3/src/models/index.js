const sequelize = require("../config/database");
const Category = require("./Category");
const Product = require("./Product");

Category.hasMany(Product, {
  foreignKey: "categoryId",
  as: "products",
  onDelete: "RESTRICT",
});

Product.belongsTo(Category, {
  foreignKey: "categoryId",
  as: "category",
});

module.exports = { sequelize, Category, Product };