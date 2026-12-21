import { CATEGORIES, LEVELS, CURRENCY } from '../config/constants.js';
import { env, getImageKitId, isImageKitConfigured } from '../config/env.js';
import { getImageKit } from '../config/imagekit.js';
import { asyncHandler } from '../utils/ApiError.js';

/** Public settings the browser needs. No secret values are returned. */
export const getConfig = (_req, res) => {
  const configured = isImageKitConfigured();
  res.json({
    imagekit: {
      configured,
      publicKey: configured ? env.imagekit.publicKey : '',
      urlEndpoint: configured ? env.imagekit.urlEndpoint : '',
      imagekitId: configured ? getImageKitId() : '',
    },
    categories: CATEGORIES,
    levels: LEVELS,
    currency: CURRENCY,
  });
};

/** Short-lived signature for a direct browser upload to ImageKit. */
export const getImageKitAuth = asyncHandler(async (_req, res) => {
  const imagekit = getImageKit();
  const params = imagekit.helper.getAuthenticationParameters();
  res.json({
    token: params.token,
    expire: params.expire,
    signature: params.signature,
  });
});
