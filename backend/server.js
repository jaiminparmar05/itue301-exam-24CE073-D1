require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const requestLogger = require("./middleware/requestLogger");
const { notFoundHandler, globalErrorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const hubRoutes = require("./routes/hubRoutes");
const parcelRoutes = require("./routes/parcelRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Register event listeners once at startup
require("./listeners/notificationListener");

function validateEnv() {
  const required = ["MONGO_URI", "JWT_SECRET", "PORT"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

const app = express();

app.use(requestLogger);
app.use(express.json());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    exposedHeaders: ["X-Cache"],
  })
);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/hubs", hubRoutes);
app.use("/api/v1/parcels", parcelRoutes);
app.use("/api/v1/admin", adminRoutes);

app.use(notFoundHandler);
app.use(globalErrorHandler);

async function startServer() {
  try {
    validateEnv();
    await connectDB(process.env.MONGO_URI);

    const port = Number(process.env.PORT) || 5000;
    app.listen(port, () => {
      console.log(`SwiftParcel backend listening on http://localhost:${port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}

startServer();
