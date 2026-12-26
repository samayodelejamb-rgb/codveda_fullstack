require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const sequelize = require("./src/config/database");
require("./src/models/User");
const authRouter = require("./src/routes/auth");
const protectedRouter = require("./src/routes/protected");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.status(200).json({ message: "Auth & RBAC API is running" });
});

app.use("/api/auth", authRouter);
app.use("/api", protectedRouter);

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
    return res.status(409).json({ error: "Email is already registered" });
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
    console.log("User table synced.");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Database startup failed:", err.message);
    process.exit(1);
  }
}

start();