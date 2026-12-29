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
      <span
        className={`relative flex items-center justify-center overflow-hidden bg-[linear-gradient(135deg,#1d342d_0%,#2f5145_55%,#557668_100%)] text-[#b7e24b] ${className}`.trim()}
        role="img"
        aria-label={alt}
      >
        <span className="absolute size-[60%] rounded-full border border-dashed border-[#b7e24b]/35" aria-hidden="true" />
        <span className="relative font-heading text-[clamp(1.4rem,5vw,2.4rem)] font-extrabold tracking-[-0.04em]">forma</span>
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
