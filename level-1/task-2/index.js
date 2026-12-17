const express = require("express");

const app = express();
const PORT = 3000;

// Middleware: lets Express read JSON sent in req.body (for POST and PUT)
const cors = require("cors");
app.use(cors());
app.use(express.json());
let nextId = 3;
const products = [
  { id: 1, name: "Wireless Mouse", price: 25, category: "Electronics" },
  { id: 2, name: "Notebook", price: 8, category: "Stationery" },
];

// Health check route: GET http://localhost:3000/
app.get("/", (req, res) => {
  res.status(200).json({ message: "Products API is running" });
});

app.get("/api/products", (req, res) => {
  res.status(200).json(products);
});

app.get("/api/products/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid product ID" });
  }

  const product = products.find((p) => p.id === id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  res.status(200).json(product);
});

app.post("/api/products", (req, res) => {
  const { name, price, category } = req.body ?? {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Product name is required" });
  }
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    return res.status(400).json({ error: "Price must be a non-negative number" });
  }

  const newProduct = {
    id: nextId++,
    name: name.trim(),
    price,
    category: typeof category === "string" && category.trim() ? category.trim() : "General",
  };

  products.push(newProduct);
  res.status(201).json(newProduct);
});

app.put("/api/products/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid product ID" });
  }

  const product = products.find((p) => p.id === id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }

  const { name, price, category } = req.body ?? {};
  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Product name is required" });
  }
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    return res.status(400).json({ error: "Price must be a non-negative number" });
  }

  product.name = name.trim();
  product.price = price;
  if (typeof category === "string" && category.trim()) {
    product.category = category.trim();
  }

  res.status(200).json(product);
});

app.delete("/api/products/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid product ID" });
  }

  const index = products.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Product not found" });
  }

  const [deleted] = products.splice(index, 1);
  res.status(200).json({ message: "Product deleted", product: deleted });
});

// Catch-all for unknown routes (must come AFTER all valid routes)
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Global error-handling middleware (must have 4 parameters: err, req, res, next)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }
  console.error(err.stack);
  res.status(500).json({ error: "Internal server error" });
});


// Start listening for requests
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});