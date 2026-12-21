import ImageKit from '@imagekit/nodejs';
import { env, isImageKitConfigured } from './env.js';

let client;

/**
 * Returns a configured ImageKit server client.
 * Throws a 503 error when the ImageKit keys are missing.
 */
export function getImageKit() {
  if (!isImageKitConfigured()) {
    const error = new Error(
      'ImageKit is not configured. Add IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT to the .env file.'
    );
    error.statusCode = 503;
    throw error;
  }

  if (!client) {
    client = new ImageKit({ privateKey: env.imagekit.privateKey });
  }

  return client;
}
