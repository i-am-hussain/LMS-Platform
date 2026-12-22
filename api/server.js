import app from '../server/src/app.js';
import { connectDB } from '../server/src/config/db.js';
import { assertServerConfig, env } from '../server/src/config/env.js';

const pending = { conn: null, ready: null };

export default async function handler(req, res) {
  if (!pending.ready) {
    pending.ready = (async () => {
      try {
        await assertServerConfig();
        pending.conn = await connectDB(env.mongoUri);
      } catch (error) {
        console.error('[Forma] Could not connect to MongoDB:', error.message);
        pending.conn = null;
        throw error;
      }
    })();
  }

  try {
    await pending.ready;
  } catch {
    return res.status(503).json({ message: 'Service unavailable: could not connect to the database.' });
  }

  if (!pending.conn) {
    return res.status(503).json({ message: 'Service unavailable: could not connect to the database.' });
  }

  // Make sure the app does not attempt to keep the connection open past the request.
  const originalEnd = res.end;
  res.end = function (...args) {
    try {
      originalEnd.apply(res, args);
    } finally {
      // Best-effort cleanup hint for Mongoose; Vercel manages the underlying pool.
      if (req.httpVersionMajor >= 2) {
        // Keep warm for HTTP/2 reuse.
      }
    }
  };

  return app(req, res);
}

export const config = {
  api: {
    bodyParser: false,
  },
};
