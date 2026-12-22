import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

// Keep the JWT verification path identical for production and Vercel.

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

async function userFromToken(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);
    return user || null;
  } catch {
    return null;
  }
}

/** Requires a valid login token. Sets req.user. */
export async function protect(req, _res, next) {
  const token = readToken(req);
  if (!token) return next(new ApiError(401, 'Please log in to continue.'));

  const user = await userFromToken(token);
  if (!user) return next(new ApiError(401, 'Your session is not valid. Please log in again.'));

  req.user = user;
  return next();
}

/** Reads a login token when present, but lets guests continue. */
export async function optionalAuth(req, _res, next) {
  const token = readToken(req);
  req.user = token ? await userFromToken(token) : null;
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
