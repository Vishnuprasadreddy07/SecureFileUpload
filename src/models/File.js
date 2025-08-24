const { DataTypes } = require("sequelize");
const sequelize = require("../db");

const File = sequelize.define("File", {
  filename: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  size: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  checksum: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  status: {
    type: DataTypes.STRING,
    defaultValue: "incomplete", // incomplete, complete, failed
  },
  uploadedChunks: {
  type: DataTypes.JSON, // stores array of uploaded chunk indexes
  defaultValue: []      // initially empty
}
});

module.exports = File;
