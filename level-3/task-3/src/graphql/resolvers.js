const jwt = require("jsonwebtoken");
const { GraphQLError } = require("graphql");
const { Op } = require("sequelize");
const { User, Category, Product } = require("../models");
const { requireAuth, requireAdmin } = require("./context");

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
}

async function runDb(fn) {
  try {
    return await fn();
  } catch (err) {
    if (err.name === "SequelizeValidationError") {
      throw new GraphQLError(err.errors.map((e) => e.message).join(", "), {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    if (err.name === "SequelizeUniqueConstraintError") {
      throw new GraphQLError("Record already exists", {
        extensions: { code: "CONFLICT" },
      });
    }
    if (err.name === "SequelizeForeignKeyConstraintError") {
      throw new GraphQLError("Cannot delete category with existing products", {
        extensions: { code: "CONFLICT" },
      });
    }
    throw err;
  }
}

const resolvers = {
  Query: {
    me: async (_, __, context) => {
      const auth = requireAuth(context);
      return User.findByPk(auth.id, {
        attributes: ["id", "name", "email", "role", "createdAt"],
      });
    },

    users: async (_, __, context) => {
      requireAdmin(context);
      return User.findAll({
        attributes: ["id", "name", "email", "role", "createdAt"],
        order: [["id", "ASC"]],
      });
    },

    categories: async () => {
      return Category.findAll({
        attributes: ["id", "name", "description"],
        order: [["name", "ASC"]],
      });
    },

    category: async (_, { id }) => {
      return Category.findByPk(Number(id), {
        attributes: ["id", "name", "description"],
      });
    },

    products: async (_, { page = 1, limit = 10, categoryId, search }) => {
      const safePage = Math.max(1, page);
      const safeLimit = Math.min(50, Math.max(1, limit));
      const offset = (safePage - 1) * safeLimit;

      const where = {};
      if (categoryId) where.categoryId = categoryId;
      if (typeof search === "string" && search.trim()) {
        where.name = { [Op.like]: `%${search.trim()}%` };
      }

      const { count, rows } = await Product.findAndCountAll({
        where,
        attributes: ["id", "name", "price", "stock", "categoryId", "createdAt"],
        order: [["id", "DESC"]],
        limit: safeLimit,
        offset,
      });

      return {
        total: count,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.max(1, Math.ceil(count / safeLimit)),
        items: rows,
      };
    },

    product: async (_, { id }) => {
      return Product.findByPk(Number(id), {
        attributes: ["id", "name", "price", "stock", "categoryId", "createdAt"],
      });
    },
  },

  Mutation: {
    signup: async (_, { name, email, password, adminKey }) => {
      let role = "user";
      if (typeof adminKey === "string" && adminKey.trim()) {
        if (!process.env.ADMIN_SETUP_KEY || adminKey.trim() !== process.env.ADMIN_SETUP_KEY) {
          throw new GraphQLError("Invalid admin setup key", {
            extensions: { code: "FORBIDDEN" },
          });
        }
        role = "admin";
      }

      const user = await runDb(() => User.create({ name, email, password, role }));
      return { token: signToken(user), user };
    },

    login: async (_, { email, password }) => {
      const user = await User.findOne({
        where: { email: String(email).trim().toLowerCase() },
      });
      if (!user || !(await user.comparePassword(password))) {
        throw new GraphQLError("Invalid email or password", {
          extensions: { code: "UNAUTHENTICATED" },
        });
      }
      return { token: signToken(user), user };
    },

    createCategory: async (_, { name, description }, context) => {
      requireAdmin(context);
      return runDb(() =>
        Category.create({
          name: name.trim(),
          description: description?.trim() || null,
        })
      );
    },

    deleteCategory: async (_, { id }, context) => {
      requireAdmin(context);
      const category = await Category.findByPk(Number(id));
      if (!category) {
        throw new GraphQLError("Category not found", {
          extensions: { code: "NOT_FOUND" },
        });
      }
      await runDb(() => category.destroy());
      return { deleted: true, id: String(id) };
    },

    createProduct: async (_, { input }, context) => {
      requireAdmin(context);
      const category = await Category.findByPk(input.categoryId);
      if (!category) {
        throw new GraphQLError("Category not found", {
          extensions: { code: "NOT_FOUND" },
        });
      }
      return runDb(() =>
        Product.create({
          name: input.name.trim(),
          price: input.price,
          stock: input.stock ?? 0,
          categoryId: input.categoryId,
        })
      );
    },

    updateProduct: async (_, { id, input }, context) => {
      requireAdmin(context);
      const product = await Product.findByPk(Number(id));
      if (!product) {
        throw new GraphQLError("Product not found", {
          extensions: { code: "NOT_FOUND" },
        });
      }

      if (input.categoryId !== undefined) {
        const category = await Category.findByPk(input.categoryId);
        if (!category) {
          throw new GraphQLError("Category not found", {
            extensions: { code: "NOT_FOUND" },
          });
        }
      }

      return runDb(() =>
        product.update({
          name: input.name !== undefined ? input.name.trim() : product.name,
          price: input.price ?? product.price,
          stock: input.stock ?? product.stock,
          categoryId: input.categoryId ?? product.categoryId,
        })
      );
    },

    deleteProduct: async (_, { id }, context) => {
      requireAdmin(context);
      const product = await Product.findByPk(Number(id));
      if (!product) {
        throw new GraphQLError("Product not found", {
          extensions: { code: "NOT_FOUND" },
        });
      }
      await product.destroy();
      return { deleted: true, id: String(id) };
    },
  },

  // Field-level resolvers powered by DataLoader (batches SQL queries!)
  Product: {
    price: (parent) => Number(parent.price),
    category: (parent, _, context) =>
      context.loaders.categoryById.load(parent.categoryId),
  },

  Category: {
    products: (parent, _, context) =>
      context.loaders.productsByCategoryId.load(parent.id),
  },
};

module.exports = resolvers;