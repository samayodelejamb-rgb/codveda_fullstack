const express = require("express");
const { Op } = require("sequelize");
const { Category, Product } = require("../models");
const { authenticate, authorize } = require("../middleware/auth");
const parseId = require("../utils/parseId");

const router = express.Router();

router.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 6));
  const offset = (page - 1) * limit;

  const where = {};
  if (req.query.categoryId) {
    const categoryId = parseId(req.query.categoryId);
    if (!categoryId) return res.status(400).json({ error: "Invalid categoryId filter" });
    where.categoryId = categoryId;
  }
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    where.name = { [Op.like]: `%${req.query.search.trim()}%` };
  }

  const { count, rows } = await Product.findAndCountAll({
    where,
    attributes: ["id", "name", "price", "stock", "categoryId", "createdAt"],
    include: [{ model: Category, as: "category", attributes: ["id", "name"] }],
    order: [["id", "DESC"]],
    limit,
    offset,
  });

  res.status(200).json({
    total: count,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(count / limit)),
    products: rows,
  });
});

router.post("/", authenticate, authorize("admin"), async (req, res) => {
  const { name, price, stock, categoryId } = req.body ?? {};
  const parsedCategoryId = parseId(categoryId);
  if (!parsedCategoryId) return res.status(400).json({ error: "Valid categoryId is required" });

  const category = await Category.findByPk(parsedCategoryId);
  if (!category) return res.status(404).json({ error: "Category not found" });

  const created = await Product.create({
    name: typeof name === "string" ? name.trim() : name,
    price,
    stock: stock ?? 0,
    categoryId: parsedCategoryId,
  });

  const product = await Product.findByPk(created.id, {
    attributes: ["id", "name", "price", "stock", "categoryId", "createdAt"],
    include: [{ model: Category, as: "category", attributes: ["id", "name"] }],
  });

  res.status(201).json(product);
});

router.put("/:id", authenticate, authorize("admin"), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid product ID" });

  const product = await Product.findByPk(id);
  if (!product) return res.status(404).json({ error: "Product not found" });

  const { name, price, stock, categoryId } = req.body ?? {};
  let nextCategoryId = product.categoryId;

  if (categoryId !== undefined) {
    const parsedCategoryId = parseId(categoryId);
    if (!parsedCategoryId) return res.status(400).json({ error: "Invalid categoryId" });

    const category = await Category.findByPk(parsedCategoryId);
    if (!category) return res.status(404).json({ error: "Category not found" });
    nextCategoryId = parsedCategoryId;
  }

  await product.update({
    name: typeof name === "string" ? name.trim() : (name ?? product.name),
    price: price ?? product.price,
    stock: stock ?? product.stock,
    categoryId: nextCategoryId,
  });

  const updated = await Product.findByPk(product.id, {
    attributes: ["id", "name", "price", "stock", "categoryId", "createdAt"],
    include: [{ model: Category, as: "category", attributes: ["id", "name"] }],
  });

  res.status(200).json(updated);
});

router.delete("/:id", authenticate, authorize("admin"), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid product ID" });

  const product = await Product.findByPk(id);
  if (!product) return res.status(404).json({ error: "Product not found" });

  await product.destroy();
  res.status(200).json({ message: "Product deleted", id });
});

module.exports = router;