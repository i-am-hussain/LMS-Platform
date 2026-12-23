import { verifyToken } from '@clerk/backend';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

async function claimsFromToken(token) {
  if (!token || !env.clerkSecretKey) return null;
  try {
    return await verifyToken(token, { secretKey: env.clerkSecretKey });
  } catch {
    return null;
  }
}

/**
 * Verifies a Clerk session token and sets req.clerkId.
 * The local User record is not required (used by the sign-up sync route).
 */
export async function verifyClerk(req, _res, next) {
  if (!env.clerkSecretKey) {
    return next(new ApiError(503, 'Sign-in is not configured on this server.'));
  }
  const token = readToken(req);
  if (!token) return next(new ApiError(401, 'Please log in to continue.'));

  const claims = await claimsFromToken(token);
  if (!claims || !claims.sub) {
    return next(new ApiError(401, 'Your session is not valid. Please log in again.'));
  }

  req.clerkId = claims.sub;
  req.auth = claims;
  return next();
}

/** Requires a signed-in Clerk user with a local User record. Sets req.user. */
export async function protect(req, _res, next) {
  return verifyClerk(req, _res, async (err) => {
    if (err) return next(err);
    const user = await User.findOne({ clerkId: req.clerkId });
    if (!user) {
      return next(new ApiError(401, 'Your session is not valid. Please log in again.'));
    }
    req.user = user;
    return next();
  });
}

/** Reads a Clerk session token when present, but lets guests continue. */
export async function optionalAuth(req, _res, next) {
  req.user = null;
  const token = readToken(req);
  const claims = await claimsFromToken(token);
  if (claims && claims.sub) {
    req.clerkId = claims.sub;
    req.user = await User.findOne({ clerkId: claims.sub });
  }
  return next();
}

/** Allows only the given roles. Use after protect. */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new ApiError(401, 'Please log in to continue.'));
    if (!roles.includes(req.user.role)) {
      const label = roles.includes('educator') ? 'educator' : roles.join(' or ');
      return next(new ApiError(403, `Only an ${label} account can do this.`));
    }
    return next();
  };
}
