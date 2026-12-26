const { Sequelize } = require("sequelize");

const commonOptions = {
  dialect: "mysql",
  logging: false,
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
};

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      ...commonOptions,
      dialectOptions:
        process.env.DB_SSL === "true"
          ? { ssl: { rejectUnauthorized: true } }
          : { allowPublicKeyRetrieval: true },
    })
  : new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASSWORD,
      {
        ...commonOptions,
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT) || 3306,
      }
    );

module.exports = sequelize;