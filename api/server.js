import compression from 'compression';
import app from '../server/src/app.js';
import { connectDB } from '../server/src/config/db.js';
import { assertServerConfig, env } from '../server/src/config/env.js';

let connection = null;
let connectionReady = null;

export default async function handler(req, res) {
  if (!connectionReady) {
    connectionReady = (async () => {
      try {
        await assertServerConfig();
        connection = await connectDB(env.mongoUri);
      } catch (error) {
        console.error('[Forma] Could not connect to MongoDB:', error.message);
        connection = null;
        throw error;
      }
    })();
  }

  try {
    await connectionReady;
  } catch {
    return res.status(503).json({ message: 'Service unavailable: could not connect to the database.' });
  }

  if (!connection) {
    return res.status(503).json({ message: 'Service unavailable: could not connect to the database.' });
  }

  try {
    compression()(req, res, () => app(req, res));
  } catch {
    app(req, res);
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
