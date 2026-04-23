 const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("Database Error: MONGODB_URI is not defined in .env.local");
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log("MongoDB Connected:", conn.connection.host);
  } catch (error) {
    console.error("Database Error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;