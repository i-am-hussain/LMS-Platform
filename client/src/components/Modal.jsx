import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ open, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center overflow-y-auto bg-[rgba(15,23,42,0.55)] p-3 backdrop-blur-[6px] sm:items-center sm:p-5 dark:bg-[rgba(2,6,16,0.72)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        className={`flex max-h-[calc(100dvh-24px)] w-full flex-col overflow-hidden rounded-[22px] bg-surface shadow-[0_30px_80px_rgba(0,0,0,0.35)] sm:max-h-[calc(100dvh-44px)] sm:rounded-2xl ${
          size === 'lg' ? 'sm:w-[min(100%,880px)]' : 'sm:w-[min(100%,480px)]'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex flex-none items-center justify-between gap-3.5 border-b border-line py-3.5 pl-5 pr-3.5 sm:py-4 sm:pl-6 sm:pr-4">
          <h2 className="font-heading text-[1.1rem] font-bold leading-tight tracking-[-0.02em] text-ink">
            {title}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto p-4 sm:p-5 sm:px-6 sm:pb-6">{children}</div>
      </div>
    </div>
  );
}
