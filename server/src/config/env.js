import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../..");

// Load project .env files when present. Vercel and Render set env vars directly,
// so dotenv is best-effort only and never fails the server when files are missing.
try {
  dotenv.config({ path: path.join(rootDir, ".env"), quiet: true });
} catch {
  // ignore
}
try {
  dotenv.config({ path: path.join(rootDir, "server", ".env"), quiet: true });
} catch {
  // ignore
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: (process.env.MONGO_URI || "").trim(),
  clerkSecretKey: (process.env.CLERK_SECRET_KEY || "").trim(),
  clientUrl: (process.env.CLIENT_URL || "http://localhost:5173").replace(
    /\/$/,
    "",
  ),
  imagekit: {
    publicKey: (process.env.IMAGEKIT_PUBLIC_KEY || "").trim(),
    privateKey: (process.env.IMAGEKIT_PRIVATE_KEY || "").trim(),
    urlEndpoint: (process.env.IMAGEKIT_URL_ENDPOINT || "")
      .trim()
      .replace(/\/$/, ""),
  },
  rootDir,
};

export const isProduction = env.nodeEnv === 'production' || process.env.VERCEL === '1';

export function assertServerConfig() {
  const missing = [];
  if (!env.mongoUri) missing.push("MONGO_URI");
  if (!env.clerkSecretKey) missing.push("CLERK_SECRET_KEY");
  if (missing.length) {
    throw new Error(
      `Missing required environment variable${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Add them to the .env file in the project root.`,
    );
  }
}

export function isImageKitConfigured() {
  const { publicKey, privateKey, urlEndpoint } = env.imagekit;
  return Boolean(publicKey && privateKey && urlEndpoint);
}

export function getImageKitId() {
  const { urlEndpoint } = env.imagekit;
  if (!urlEndpoint) return "";
  try {
    const parsed = new URL(urlEndpoint);
    return parsed.pathname.split("/").filter(Boolean)[0] || "";
  } catch {
    return "";
  }
}
