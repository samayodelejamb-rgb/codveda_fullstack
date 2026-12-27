require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@as-integrations/express5");

const { sequelize } = require("./src/models");
const typeDefs = require("./src/graphql/typeDefs");
const resolvers = require("./src/graphql/resolvers");
const { buildContext } = require("./src/graphql/context");

const PORT = Number(process.env.PORT) || 4000;

async function start() {
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing in .env");
    process.exit(1);
  }

  await sequelize.authenticate();
  await sequelize.sync();
  console.log("Connected to MySQL & synced models:", process.env.DB_NAME);

  const app = express();
  const apollo = new ApolloServer({ typeDefs, resolvers });
  await apollo.start();

  app.get("/", (req, res) => {
    res.status(200).json({
      message: "Codveda GraphQL API is running",
      graphqlEndpoint: "/graphql",
    });
  });

  app.use(
    "/graphql",
    cors(),
    express.json(),
    expressMiddleware(apollo, {
      context: async ({ req }) => buildContext({ req }),
    })
  );

  app.listen(PORT, () => {
    console.log(`GraphQL server ready at http://localhost:${PORT}/graphql`);
  });
}

start().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});