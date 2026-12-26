require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const compression = require("compression");
const helmet = require("helmet");
const { sequelize } = require("./src/models");

const authRouter = require("./src/routes/auth");
const categoriesRouter = require("./src/routes/categories");
const productsRouter = require("./src/routes/products");
const adminRouter = require("./src/routes/admin");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.set("trust proxy", 1);
app.use(helmet());
app.use(compression());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.status(200).json({ message: "Codveda Full-Stack API is running" });
});

app.use("/api/auth", authRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/products", productsRouter);
app.use("/api/admin", adminRouter);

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
      error: err.errors.map((e) => e.message).join(", ") || "Duplicate record",
    });
  }
  if (err.name === "SequelizeForeignKeyConstraintError") {
    return res.status(409).json({
      error: "Cannot delete category while products still belong to it",
    });
  }

  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

async function start() {
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing in .env");
    process.exit(1);
  }

  try {
    await sequelize.authenticate();
    console.log("Connected to MySQL database:", process.env.DB_NAME);

    await sequelize.sync();
    console.log("All models synced.");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Database startup failed:", err.message);
    process.exit(1);
  }
}

start();