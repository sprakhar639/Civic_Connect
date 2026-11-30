import "dotenv/config";
import http from "node:http";
import app from "./app.js";
import connectDB from "./src/config/db.js";

const port = Number(process.env.PORT || 5000);

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 64)
    throw new Error("JWT_SECRET must be at least 64 characters.");
  if (!process.env.INTERNAL_API_KEY || process.env.INTERNAL_API_KEY.length < 32)
    throw new Error("INTERNAL_API_KEY must be at least 32 characters.");
  await connectDB();
  const server = http.createServer(app);
  server.listen(port, () =>
    console.log(`CivicConnect API listening on port ${port}`),
  );

  const shutdown = (signal) => {
    console.log(`${signal} received. Closing server...`);
    server.close(async () => {
      const mongoose = await import("mongoose");
      await mongoose.default.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((error) => {
  console.error("Failed to start backend:", error);
  process.exit(1);
});
