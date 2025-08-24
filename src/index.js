const express = require("express");
const sequelize = require("./db");
const File = require("./models/File");
const uploadRouter = require("./routes/upload");

const app = express();

app.use(express.json());
app.use("/upload", uploadRouter);

const start = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log("Database connected!");

    app.listen(8000, () => {
      console.log("Server running on http://localhost:8000");
    });
  } catch (err) {
    console.error("Error starting server:", err);
  }
};

start();
