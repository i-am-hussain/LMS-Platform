import { useEffect, useMemo, useRef } from 'react';
import { videoPlayer } from '@imagekit/video-player';
import '@imagekit/video-player/styles.css';
import { useConfig } from '../context/ConfigContext.jsx';

function isFromImageKit(src, urlEndpoint) {
  if (!src || !urlEndpoint) return false;
  try {
    const video = new URL(src);
    const endpoint = new URL(urlEndpoint);
    return (
      video.origin === endpoint.origin &&
      video.pathname.startsWith(endpoint.pathname.replace(/\/$/, '') + '/')
    );
  } catch {
    return false;
  }
}

/**
 * Returns the 11-character YouTube video ID for a YouTube link, or "".
 * Handles youtube.com/watch?v=, youtu.be/, /embed/, /shorts/, /live/ and
 * music.youtube.com. The link may have extra query values or a timestamp.
 */
export function getYouTubeId(src) {
  if (!src) return '';
  try {
    const url = new URL(src.trim());
    const host = url.hostname.replace(/^(www|m|music)\./, '').toLowerCase();
    if (host === 'youtu.be') {
      return cleanYouTubeId(url.pathname.split('/')[1]);
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (url.pathname === '/watch') {
        return cleanYouTubeId(url.searchParams.get('v'));
      }
      const match = url.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/);
      if (match) return cleanYouTubeId(match[2]);
    }
    return '';
  } catch {
    return '';
  }
}

function cleanYouTubeId(value) {
  if (!value) return '';
  return /^[A-Za-z0-9_-]{11}$/.test(value) ? value : '';
}

/**
 * ImageKit Video Player mounted imperatively inside a container owned by React.
 * Video.js moves and removes nodes inside its own container, so letting it
 * manage that subtree avoids React unmount errors when lessons change.
 */
function ImageKitPlayer({ source, ikOptions, label }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let player = null;
    const videoElement = document.createElement('video');
    videoElement.className = 'video-js vjs-default-skin';
    videoElement.setAttribute('controls', '');
    videoElement.setAttribute('playsinline', '');
    videoElement.setAttribute('preload', 'auto');
    videoElement.setAttribute('aria-label', label || 'Lesson video');
    container.replaceChildren(videoElement);

    try {
      player = videoPlayer(videoElement, ikOptions, {
        controls: true,
        preload: 'auto',
        fluid: false,
        playbackRates: [0.75, 1, 1.25, 1.5, 2],
      });
      player.src(source);
    } catch (error) {
      console.error(
        'ImageKit player could not start. Falling back to native video.',
        error,
      );
      container.replaceChildren();
      const fallback = document.createElement('video');
      fallback.controls = true;
      fallback.playsInline = true;
      fallback.preload = 'metadata';
      fallback.className = 'size-full bg-black object-contain';
      fallback.src = source.src;
      fallback.setAttribute('aria-label', label || 'Lesson video');
      container.appendChild(fallback);
    }

    return () => {
      try {
        if (
          player &&
          typeof player.isDisposed === 'function' &&
          !player.isDisposed()
        ) {
          player.dispose();
        } else if (player && typeof player.dispose === 'function') {
          player.dispose();
        }
      } catch (error) {
        console.warn('ImageKit player cleanup warning:', error);
      }
      container.replaceChildren();
    };
  }, [source, ikOptions, label]);

  return <div ref={containerRef} className="absolute inset-0 [&_.video-js]:size-full [&_video]:size-full" />;
}

const frame = 'relative aspect-video w-full overflow-hidden rounded-xl bg-black';

/**
 * Plays a lesson.
 * ImageKit-hosted videos use the ImageKit Video Player (adaptive streaming,
 * seek thumbnails and the full Video.js control bar). YouTube links play in a
 * YouTube embed frame, because the HTML5 video element cannot play them.
 * Other links and local setups without ImageKit keys use a normal HTML5 video
 * element.
 */
export default function VideoPlayer({
  videoUrl,
  title = 'Lesson video',
  description = '',
  poster = '',
}) {
  const { config } = useConfig();
  const imagekit = config?.imagekit;
  const fromImageKit = isFromImageKit(videoUrl, imagekit?.urlEndpoint);
  const youTubeId = getYouTubeId(videoUrl);

  const ikOptions = useMemo(
    () => ({
      imagekitId: imagekit?.imagekitId || '',
      seekThumbnails: true,
      hideContextMenu: true,
      floatingWhenNotVisible: null,
    }),
    [imagekit?.imagekitId],
  );

  const source = useMemo(
    () => ({
      src: videoUrl,
      info: {
        title,
        description: description ? description.slice(0, 180) : undefined,
      },
    }),
    [videoUrl, title, description],
  );

  if (!videoUrl) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-xl border border-line bg-surface-soft font-sans text-[0.85rem] text-muted">
        <p>This lesson has no video yet.</p>
      </div>
    );
  }

  if (youTubeId) {
    return (
      <div className={frame}>
        <iframe
          key={youTubeId}
          className="absolute inset-0 size-full border-0"
          src={`https://www.youtube.com/embed/${youTubeId}?rel=0&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  if (imagekit?.configured && imagekit.imagekitId && fromImageKit) {
    return (
      <div className={frame}>
        <ImageKitPlayer source={source} ikOptions={ikOptions} label={title} />
      </div>
    );
  }

  return (
    <div className={frame}>
      <video
        key={videoUrl}
        className="size-full bg-black object-contain"
        controls
        playsInline
        preload="metadata"
        poster={poster || undefined}
        aria-label={title}
      >
        <source src={videoUrl} />
        Your browser cannot play this video. Try a modern browser such as
        Chrome, Edge or Firefox.
      </video>
    </div>
  );
}
