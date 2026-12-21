import { Image } from '@imagekit/react';
import { useConfig } from '../context/ConfigContext.jsx';

function isFromImageKit(src, urlEndpoint) {
  if (!src || !urlEndpoint) return false;
  try {
    const image = new URL(src);
    const endpoint = new URL(urlEndpoint);
    return (
      image.origin === endpoint.origin &&
      image.pathname.startsWith(endpoint.pathname.replace(/\/$/, '') + '/')
    );
  } catch {
    return false;
  }
}

/**
 * Shows a course image.
 * ImageKit-hosted images use the ImageKit <Image> component for resizing,
 * automatic format selection, quality compression and responsive src sets.
 * Other image URLs use a normal lazy-loaded <img>.
 */
export default function MediaImage({
  src,
  alt = '',
  className = '',
  transformation,
  width = 720,
  height = 405,
  eager = false,
}) {
  const { config } = useConfig();
  const imagekit = config?.imagekit;

  if (!src) {
    return (
      <span className={`media-fallback ${className}`.trim()} role="img" aria-label={alt}>
        <span className="media-fallback__word">forma</span>
      </span>
    );
  }

  if (imagekit?.configured && isFromImageKit(src, imagekit.urlEndpoint)) {
    return (
      <Image
        src={src}
        alt={alt}
        className={className}
        width={width}
        height={height}
        loading={eager ? 'eager' : 'lazy'}
        transformation={
          transformation || [{ width, height, quality: 80, format: 'auto' }]
        }
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}
