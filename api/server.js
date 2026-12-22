let connection = null;
let connectionReady = null;

export default async function handler(req, res) {
  const { default: app } = await import("../server/src/app.js");
  const { connectDB } = await import("../server/src/config/db.js");
  const { assertServerConfig, env } =
    await import("../server/src/config/env.js");

  if (!connectionReady) {
    connectionReady = (async () => {
      try {
        await assertServerConfig();
        connection = await connectDB(env.mongoUri);
      } catch (error) {
        console.error("[Forma] Could not connect to MongoDB:", error.message);
        connection = null;
        throw error;
      }
    })();
  }

  try {
    await connectionReady;
  } catch {
    return res
      .status(503)
      .json({
        message: "Service unavailable. Could not connect to the database.",
      });
  }

  if (!connection) {
    return res
      .status(503)
      .json({
        message: "Service unavailable. Could not connect to the database.",
      });
  }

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
