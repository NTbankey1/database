import cors from "cors";
import "dotenv/config";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";

import { getConfig } from "./config/config.js";
import { connectToDatabase } from "./config/db.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import todosRouter from "./routes/todos.js";

const app = express();

// Config
const { PORT, MONGODB_URI, CORS_ORIGIN } = getConfig();

// Middleware
app.use(helmet());
app.use(cors({ origin: CORS_ORIGIN === "*" ? true : CORS_ORIGIN, credentials: true }));
app.use(express.json());
app.use(morgan("dev"));

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Routes
app.use("/api/todos", todosRouter);

// 404 and Errors
app.use(notFound);
app.use(errorHandler);

async function start() {
  try {
    await connectToDatabase(MONGODB_URI);
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}

start();
