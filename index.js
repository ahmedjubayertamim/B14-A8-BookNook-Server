
import "dotenv/config";
import express from "express";
import cors from "cors";

import {
  connectDB,
  closeDB,
  pingDB,
} from "./config/db.js";

import { formatMongoErrorDetails } from "./config/mongo-error.js";

import testProtectedRoutes from "./routes/testProtected.js";
import bookRoutes from "./routes/bookRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import borrowRoutes from "./routes/borrowRoutes.js";

const app = express();

const PORT = process.env.PORT || 8800;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

// Middleware
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());

// Root API
app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome to BookNook API",
  });
});

// Health Check API
app.get("/health", async (req, res) => {
  try {
    await pingDB();

    return res.status(200).json({
      success: true,
      message: "BookNook server is healthy",
      database: "connected",
    });
  } catch (error) {
    console.error(
      "Health check failed:",
      formatMongoErrorDetails(error, process.env.MONGODB_URI)
    );

    return res.status(503).json({
      success: false,
      message: "BookNook server cannot reach the database",
      database: "disconnected",
    });
  }
});

// API Routes
app.use("/api/test", testProtectedRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/borrows", borrowRoutes);

// Start Server
let server;
let isShuttingDown = false;

const startServer = async () => {
  try {
    await connectDB();

    server = app.listen(PORT, () => {
      console.log(`BookNook server running on port ${PORT}`);
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error instanceof Error
        ? error.message
        : "Unknown startup error."
    );

    try {
      await closeDB();
    } catch {
      console.error("Could not close MongoDB client.");
    }

    process.exitCode = 1;
  }
};

// Graceful Shutdown
const shutdown = async () => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log("Shutting down BookNook server...");

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await closeDB();

    console.log("BookNook server shut down successfully.");
  } catch (error) {
    console.error(
      "Graceful shutdown failed:",
      error instanceof Error
        ? error.message
        : "Unknown shutdown error."
    );

    process.exitCode = 1;
  }
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Initialize Application
startServer();
