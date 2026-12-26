require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { sequelize } = require("./src/models");
const categoriesRouter = require("./src/routes/categories");
const productsRouter = require("./src/routes/products");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({ message: "MySQL + Sequelize Products API is running" });
});

app.use("/api/categories", categoriesRouter);
app.use("/api/products", productsRouter);

app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }
  if (err.name === "SequelizeValidationError") {
    return res.status(400).json({
      error: "Validation failed",
      details: err.errors.map((e) => e.message),
    });
  }
  if (err.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({
      error: "Duplicate value",
      details: err.errors.map((e) => e.message),
    });
  }
  if (err.name === "SequelizeForeignKeyConstraintError") {
    return res.status(409).json({
      error: "Operation blocked by existing related records",
    });
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

async function start() {
  try {
    await sequelize.authenticate();
    console.log("Connected to MySQL database:", process.env.DB_NAME);

    await sequelize.sync();
    console.log("Models synced with MySQL tables.");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Database startup failed:", err.message);
    process.exit(1);
  }
}

start();