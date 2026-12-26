const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

function sendAuthResponse(res, statusCode, user) {
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );

  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 24 * 60 * 60 * 1000,
  });

  res.status(statusCode).json({
    user: user.toSafeJSON(),
    token,
  });
}

router.post("/signup", async (req, res) => {
  const { name, email, password, adminKey } = req.body ?? {};

  let role = "user";
  if (adminKey !== undefined) {
    if (!process.env.ADMIN_SETUP_KEY || adminKey !== process.env.ADMIN_SETUP_KEY) {
      return res.status(403).json({ error: "Invalid admin setup key" });
    }
    role = "admin";
  }

  const user = await User.create({ name, email, password, role });
  sendAuthResponse(res, 201, user);
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = await User.findOne({ where: { email: email.trim().toLowerCase() } });
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  sendAuthResponse(res, 200, user);
});

router.post("/logout", (req, res) => {
  res.clearCookie("token");
  res.status(200).json({ message: "Logged out successfully" });
});

router.get("/me", authenticate, async (req, res) => {
  const user = await User.findByPk(req.user.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  res.status(200).json({ user: user.toSafeJSON() });
});

module.exports = router;