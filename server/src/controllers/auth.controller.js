import { createClerkClient } from "@clerk/backend";
import { User } from "../models/User.js";
import { env } from "../config/env.js";
import { ApiError, asyncHandler } from "../utils/ApiError.js";
import { serializeUser } from "../utils/serializers.js";

function clerk() {
  return createClerkClient({ secretKey: env.clerkSecretKey });
}

/**
 * Creates or updates the local User for the signed-in Clerk user.
 * A role can be chosen once, when the local record is first created.
 */
export const sync = asyncHandler(async (req, res) => {
  const requestedRole = req.body?.role === "educator" ? "educator" : "student";

  const clerkUser = await clerk().users.getUser(req.clerkId);
  const email = (
    clerkUser.primaryEmailAddress?.emailAddress ||
    clerkUser.emailAddresses?.[0]?.emailAddress ||
    ""
  )
    .trim()
    .toLowerCase();
  const name =
    [clerkUser.firstName, clerkUser.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    clerkUser.username ||
    (email ? email.split("@")[0] : "Forma user");
  const avatarUrl = clerkUser.imageUrl || "";

  let user = await User.findOne({ clerkId: req.clerkId });

  if (!user && email) {
    // Link an existing local record (for example from the seed data) by email.
    user = await User.findOne({ email, clerkId: { $in: [null, undefined] } });
    if (user) user.clerkId = req.clerkId;
  }

  if (!user) {
    user = new User({
      clerkId: req.clerkId,
      name,
      email,
      role: requestedRole,
      avatarUrl,
    });
  } else {
    if (!user.name && name) user.name = name;
    if (!user.avatarUrl && avatarUrl) user.avatarUrl = avatarUrl;
  }

  await user.save();
  res.json({ user: serializeUser(user, { includeEmail: true }) });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: serializeUser(req.user, { includeEmail: true }) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, headline, bio, avatarUrl } = req.body;

  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (trimmed.length < 2)
      throw new ApiError(400, "Name must be at least 2 characters.");
    if (trimmed.length > 80)
      throw new ApiError(400, "Name cannot be longer than 80 characters.");
    req.user.name = trimmed;
  }
  if (headline !== undefined)
    req.user.headline = String(headline).trim().slice(0, 100);
  if (bio !== undefined) req.user.bio = String(bio).trim().slice(0, 600);
  if (avatarUrl !== undefined) {
    const url = String(avatarUrl).trim();
    if (url && !/^https?:\/\//i.test(url))
      throw new ApiError(
        400,
        "Avatar URL must start with http:// or https://.",
      );
    req.user.avatarUrl = url;
  }

  await req.user.save();
  res.json({ user: serializeUser(req.user, { includeEmail: true }) });
});
