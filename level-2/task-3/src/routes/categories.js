const express = require("express");
const { Category, Product } = require("../models");

const router = express.Router();

function parseId(raw) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

router.get("/", async (req, res) => {
  const categories = await Category.findAll({
    attributes: ["id", "name", "description", "createdAt"],
    order: [["name", "ASC"]],
  });
  res.status(200).json(categories);
});

router.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid category ID" });

  const category = await Category.findByPk(id, {
    attributes: ["id", "name", "description", "createdAt"],
    include: [
      {
        model: Product,
        as: "products",
        attributes: ["id", "name", "price", "stock"],
      },
    ],
  });
  if (!category) return res.status(404).json({ error: "Category not found" });

  res.status(200).json(category);
});

router.post("/", async (req, res) => {
  const { name, description } = req.body ?? {};
  const category = await Category.create({
    name: typeof name === "string" ? name.trim() : name,
    description: typeof description === "string" ? description.trim() : null,
  });
  res.status(201).json(category);
});

router.put("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid category ID" });

  const category = await Category.findByPk(id);
  if (!category) return res.status(404).json({ error: "Category not found" });

  const { name, description } = req.body ?? {};
  await category.update({
    name: typeof name === "string" ? name.trim() : name,
    description: typeof description === "string" ? description.trim() : category.description,
  });
  res.status(200).json(category);
});

router.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid category ID" });

  const category = await Category.findByPk(id);
  if (!category) return res.status(404).json({ error: "Category not found" });

  await category.destroy();
  res.status(200).json({ message: "Category deleted", id });
});

module.exports = router;