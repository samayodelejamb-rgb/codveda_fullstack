const express = require("express");
const { Category, Product } = require("../models");
const { authenticate, authorize } = require("../middleware/auth");
const parseId = require("../utils/parseId");

const router = express.Router();

router.get("/", async (req, res) => {
  const categories = await Category.findAll({
    attributes: ["id", "name", "description"],
    order: [["name", "ASC"]],
  });
  res.status(200).json(categories);
});

router.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid category ID" });

  const category = await Category.findByPk(id, {
    attributes: ["id", "name", "description"],
    include: [{ model: Product, as: "products", attributes: ["id", "name", "price", "stock"] }],
  });
  if (!category) return res.status(404).json({ error: "Category not found" });

  res.status(200).json(category);
});

router.post("/", authenticate, authorize("admin"), async (req, res) => {
  const { name, description } = req.body ?? {};
  const category = await Category.create({
    name: typeof name === "string" ? name.trim() : name,
    description: typeof description === "string" && description.trim() ? description.trim() : null,
  });
  res.status(201).json(category);
});

router.delete("/:id", authenticate, authorize("admin"), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid category ID" });

  const category = await Category.findByPk(id);
  if (!category) return res.status(404).json({ error: "Category not found" });

  await category.destroy();
  res.status(200).json({ message: "Category deleted", id });
});

module.exports = router;