const express = require("express");
const { User } = require("../models");
const { authenticate, authorize } = require("../middleware/auth");
const parseId = require("../utils/parseId");

const router = express.Router();

router.use(authenticate, authorize("admin"));

router.get("/users", async (req, res) => {
  const users = await User.findAll({
    attributes: ["id", "name", "email", "role", "createdAt"],
    order: [["id", "ASC"]],
  });
  res.status(200).json(users);
});

router.patch("/users/:id/role", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid user ID" });

  const { role } = req.body ?? {};
  if (role !== "user" && role !== "admin") {
    return res.status(400).json({ error: "Role must be 'user' or 'admin'" });
  }

  const user = await User.findByPk(id);
  if (!user) return res.status(404).json({ error: "User not found" });

  await user.update({ role });
  res.status(200).json(user.toSafeJSON());
});

module.exports = router;