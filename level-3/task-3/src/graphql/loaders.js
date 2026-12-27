const DataLoader = require("dataloader");
const { Category, Product } = require("../models");

function createLoaders() {
  return {
    categoryById: new DataLoader(async (categoryIds) => {
      const rows = await Category.findAll({
        where: { id: [...new Set(categoryIds)] },
      });
      const byId = new Map(rows.map((c) => [c.id, c]));
      return categoryIds.map((id) => byId.get(id) || null);
    }),

    productsByCategoryId: new DataLoader(async (categoryIds) => {
      const rows = await Product.findAll({
        where: { categoryId: [...new Set(categoryIds)] },
        order: [["id", "ASC"]],
      });
      const grouped = new Map(categoryIds.map((id) => [id, []]));
      for (const product of rows) {
        grouped.get(product.categoryId)?.push(product);
      }
      return categoryIds.map((id) => grouped.get(id) || []);
    }),
  };
}

module.exports = { createLoaders };