import { useMemo } from 'react';
import { IKVideoPlayer } from '@imagekit/video-player/react';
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
 * Plays a lesson.
 * With ImageKit configured, videos use the ImageKit Video Player (adaptive
 * streaming, seek thumbnails and a full control bar). Without ImageKit keys,
 * a normal HTML5 video element keeps local development usable.
 */
export default function VideoPlayer({ videoUrl, title = 'Lesson video', description = '', poster = '' }) {
  const { config } = useConfig();
  const imagekit = config?.imagekit;
  const fromImageKit = isFromImageKit(videoUrl, imagekit?.urlEndpoint);

  const ikOptions = useMemo(
    () => ({
      imagekitId: imagekit?.imagekitId || '',
      seekThumbnails: fromImageKit,
      hideContextMenu: true,
      floatingWhenNotVisible: null,
    }),
    [imagekit?.imagekitId, fromImageKit]
  );

  const source = useMemo(
    () => ({
      src: videoUrl,
      info: {
        title,
        description: description ? description.slice(0, 180) : undefined,
      },
    }),
    [videoUrl, title, description]
  );

  if (!videoUrl) {
    return (
      <div className="video-player video-player--empty">
        <p>This lesson has no video yet.</p>
      </div>
    );
  }

  if (imagekit?.configured && imagekit.imagekitId) {
    return (
      <div className="video-player video-player--ik">
        <IKVideoPlayer key={videoUrl} ikOptions={ikOptions} source={source} />
      </div>
    );
  }

  return (
    <div className="video-player">
      <video
        key={videoUrl}
        className="video-player__native"
        controls
        playsInline
        preload="metadata"
        poster={poster || undefined}
        aria-label={title}
      >
        <source src={videoUrl} />
        Your browser cannot play this video. Try a modern browser such as Chrome, Edge or Firefox.
      </video>
    </div>
  );
}
