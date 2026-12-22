import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import compression from "compression";
import express from "express";

import app from "./app.js";
import { connectDB } from "./config/db.js";
import { assertServerConfig, env } from "./config/env.js";
import mongoose from "mongoose";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function start() {
  try {
    assertServerConfig();
    await connectDB(env.mongoUri);
  } catch (error) {
    console.error(`\n[Forma] Could not start the server: ${error.message}\n`);
    process.exit(1);
  }

  // gzip responses except already-compressed assets
  app.use(compression());

  const server = app.listen(env.port, () => {
    console.log(`Forma API listening on http://localhost:${env.port}`);
  });

  // Disable ANSI color codes in production logs so Vercel output stays clean.
  if (env.nodeEnv === 'production' || process.env.VERCEL === '1') {
    process.env.DEBUG = undefined;
  }

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Closing server...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start();
