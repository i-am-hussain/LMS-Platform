import { User } from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { serializeUser } from '../utils/serializers.js';
import { signToken } from '../utils/token.js';

export const register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const role = req.body.role === 'educator' ? 'educator' : 'student';

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email and password are required.');
  }
  if (password.length < 8) {
    throw new ApiError(400, 'Password must be at least 8 characters.');
  }

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, 'An account with this email already exists.');

  const user = await User.create({ name, email, password, role });
  res.status(201).json({
    token: signToken(user),
    user: serializeUser(user, { includeEmail: true }),
  });
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!email || !password) throw new ApiError(400, 'Email and password are required.');

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Email or password is not correct.');
  }

  res.json({
    token: signToken(user),
    user: serializeUser(user, { includeEmail: true }),
  });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: serializeUser(req.user, { includeEmail: true }) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, email, headline, bio, avatarUrl } = req.body;

  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (trimmed.length < 2) throw new ApiError(400, 'Name must be at least 2 characters.');
    if (trimmed.length > 80) throw new ApiError(400, 'Name cannot be longer than 80 characters.');
    req.user.name = trimmed;
  }
  if (email !== undefined) {
    const next = String(email).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(next)) throw new ApiError(400, 'Enter a valid email address.');
    if (next !== req.user.email) {
      const existing = await User.findOne({ email: next, _id: { $ne: req.user._id } });
      if (existing) throw new ApiError(409, 'An account with this email already exists.');
      req.user.email = next;
    }
  }
  if (headline !== undefined) req.user.headline = String(headline).trim().slice(0, 100);
  if (bio !== undefined) req.user.bio = String(bio).trim().slice(0, 600);
  if (avatarUrl !== undefined) {
    const url = String(avatarUrl).trim();
    if (url && !/^https?:\/\//i.test(url)) throw new ApiError(400, 'Avatar URL must start with http:// or https://.');
    req.user.avatarUrl = url;
  }

  await req.user.save();
  res.json({ user: serializeUser(req.user, { includeEmail: true }) });
});
