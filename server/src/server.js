import app from './app.js';
import { connectDB } from './config/db.js';
import { assertServerConfig, env } from './config/env.js';
import mongoose from 'mongoose';

async function start() {
  try {
    assertServerConfig();
    await connectDB(env.mongoUri);
  } catch (error) {
    console.error(`\n[Forma] Could not start the server: ${error.message}\n`);
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`Forma API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Closing server...`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
