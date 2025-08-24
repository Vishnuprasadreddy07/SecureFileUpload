const { Sequelize } = require("sequelize");

const sequelize = new Sequelize("uploads", "upload_user", "upload_pass", {
  host: "localhost",
  dialect: "postgres",
});

module.exports = sequelize;
