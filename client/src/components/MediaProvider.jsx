import { ImageKitProvider } from '@imagekit/react';
import { useConfig } from '../context/ConfigContext.jsx';

/**
 * Gives ImageKit's React components the URL endpoint for this account.
 * When ImageKit is not configured yet, children render with a plain <img> fallback.
 */
export default function MediaProvider({ children }) {
  const { config } = useConfig();
  const imagekit = config?.imagekit;

  if (!imagekit?.configured) return children;

  return <ImageKitProvider urlEndpoint={imagekit.urlEndpoint}>{children}</ImageKitProvider>;
}
