import { useCallback, useRef, useState } from 'react';
import { upload } from '@imagekit/react';
import { CloudUpload, X } from 'lucide-react';
import { api } from '../api/client.js';
import { useConfig } from '../context/ConfigContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const LIMITS = {
  image: {
    bytes: 5 * 1024 * 1024,
    accept: 'image/png,image/jpeg,image/webp,image/gif',
    label: 'images under 5 MB',
  },
  video: {
    bytes: 500 * 1024 * 1024,
    accept: 'video/mp4,video/webm,video/quicktime,video/x-m4v,video/x-matroska',
    label: 'videos under 500 MB',
  },
};

function safeFileName(name) {
  return String(name || 'file')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .slice(-80);
}

/**
 * Picks a file and uploads it directly from the browser to ImageKit.
 * The API only signs the upload, so large videos never pass through our server.
 */
export default function ImageKitUpload({
  kind = 'video',
  folder,
  label,
  compact = false,
  onUploaded,
  disabled = false,
  authPath = '/imagekit/auth',
}) {
  const { config } = useConfig();
  const { toast } = useToast();
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const limits = LIMITS[kind] || LIMITS.video;
  const configured = Boolean(config?.imagekit?.configured);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!configured) {
      toast.error(
        'Add your ImageKit keys to the .env file to turn on uploads. You can paste a link instead.',
      );
      return;
    }
    if (limits.accept && !limits.accept.split(',').includes(file.type)) {
      toast.error(`Please choose a supported ${kind} file (${limits.label}).`);
      return;
    }
    if (file.size > limits.bytes) {
      toast.error(`That file is too large. Use ${limits.label}.`);
      return;
    }

    setUploading(true);
    setProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const auth = await api(authPath);
      const result = await upload({
        file,
        fileName: safeFileName(file.name),
        publicKey: config.imagekit.publicKey,
        signature: auth.signature,
        token: auth.token,
        expire: auth.expire,
        folder,
        useUniqueFileName: true,
        abortSignal: controller.signal,
        onProgress: (progressEvent) => {
          if (progressEvent.total > 0) {
            setProgress(
              Math.min(
                99,
                Math.round((progressEvent.loaded / progressEvent.total) * 100),
              ),
            );
          }
        },
      });
      setProgress(100);
      onUploaded?.(result);
    } catch (error) {
      if (error?.name === 'AbortError' || controller.signal.aborted) {
        toast.info('Upload cancelled.');
      } else {
        console.error('ImageKit upload failed:', error);
        toast.error(
          error?.message ||
            'Upload failed. Check your ImageKit keys and try again.',
        );
      }
    } finally {
      abortRef.current = null;
      setUploading(false);
      window.setTimeout(() => setProgress(0), 800);
    }
  }

  return (
    <div className={`flex min-w-0 flex-col gap-2 ${compact ? 'w-full' : ''}`}>
      <input
        ref={inputRef}
        type="file"
        accept={limits.accept}
        className="sr-only"
        onChange={handleFile}
        disabled={disabled || uploading}
        tabIndex={-1}
        aria-hidden="true"
      />
      <button
        type="button"
        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-[9px] border border-line-strong bg-surface px-3.5 py-2.5 font-sans text-[0.82rem] font-semibold text-ink transition-colors hover:border-primary hover:text-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || uploading || !configured}
        title={!configured ? 'ImageKit is not configured yet' : undefined}
      >
        <CloudUpload size={17} aria-hidden="true" className="flex-none" />
        <span className="truncate">
          {uploading
            ? `Uploading ${progress}%`
            : label || (kind === 'image' ? 'Upload image' : 'Upload video')}
        </span>
      </button>
      {uploading && (
        <div className="flex items-center gap-2">
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={progress}
          >
            <span className="block h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${progress}%` }} />
          </div>
          <button
            type="button"
            onClick={cancel}
            className="icon-btn size-6 rounded-full"
            aria-label="Cancel upload"
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
