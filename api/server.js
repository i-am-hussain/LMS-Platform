import app from "../server/src/app.js";
import { connectDB } from "../server/src/config/db.js";
import { assertServerConfig, env } from "../server/src/config/env.js";

let connection = null;
let connectionReady = null;

function sendServiceUnavailable(res) {
  if (res.headersSent) return;
  res.statusCode = 503;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(
    JSON.stringify({
      message: "Service unavailable. Could not connect to the database.",
    }),
  );
}

export default async function handler(req, res) {
  if (!connectionReady) {
    connectionReady = (async () => {
      try {
        assertServerConfig();
        connection = await connectDB(env.mongoUri);
      } catch (error) {
        console.error("[Forma] Could not connect to MongoDB:", error.message);
        connection = null;
        // Allow the next request to retry the connection.
        connectionReady = null;
        throw error;
      }
    })();
  }

  try {
    await connectionReady;
  } catch {
    return sendServiceUnavailable(res);
  }

  if (!connection) {
    return sendServiceUnavailable(res);
  }

  // Express accepts the plain Node request and response that Vercel passes in.
  return app(req, res);
}

export const config = {
  api: {
    bodyParser: false,
  },
};

// Allow the React app to keep trying /api/config in dev without page reloads.
handler.isDev =
  process.env.NODE_ENV !== "production" || process.env.VERCEL !== "1";
