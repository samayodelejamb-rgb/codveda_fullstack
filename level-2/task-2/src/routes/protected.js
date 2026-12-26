const express = require("express");
const User = require("../models/User");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

// Any authenticated user ("user" or "admin")
router.get("/dashboard", authenticate, (req, res) => {
  res.status(200).json({
    message: `Welcome to your dashboard, ${req.user.email}`,
    role: req.user.role,
  });
});

// Admin only
router.get("/admin/users", authenticate, authorize("admin"), async (req, res) => {
  const users = await User.findAll({
    attributes: ["id", "name", "email", "role", "createdAt"],
    order: [["id", "ASC"]],
  });
  res.status(200).json({ count: users.length, users });
});

// Admin only: update a user's role
router.patch("/admin/users/:id/role", authenticate, authorize("admin"), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid user ID" });
  }

  const { role } = req.body ?? {};
  if (role !== "user" && role !== "admin") {
    return res.status(400).json({ error: "Role must be 'user' or 'admin'" });
  }

  const user = await User.findByPk(id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  await user.update({ role });
  res.status(200).json({ user: user.toSafeJSON() });
});

module.exports = router;