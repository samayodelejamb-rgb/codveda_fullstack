const jwt = require("jsonwebtoken");
const { GraphQLError } = require("graphql");
const { createLoaders } = require("./loaders");

function buildContext({ req }) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  let user = null;
  if (token) {
    try {
      user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      user = null;
    }
  }

  return {
    user,
    loaders: createLoaders(),
  };
}

function requireAuth(context) {
  if (!context.user) {
    throw new GraphQLError("Authentication required", {
      extensions: { code: "UNAUTHENTICATED" },
    });
  }
  return context.user;
}

function requireAdmin(context) {
  const user = requireAuth(context);
  if (user.role !== "admin") {
    throw new GraphQLError("Forbidden: admin role required", {
      extensions: { code: "FORBIDDEN" },
    });
  }
  return user;
}

module.exports = { buildContext, requireAuth, requireAdmin };