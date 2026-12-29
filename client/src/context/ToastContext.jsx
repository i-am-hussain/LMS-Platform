import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICONS = {
  success: CircleCheck,
  error: CircleAlert,
  info: Info,
};

const ICON_TONE = {
  success: 'text-lime',
  error: 'text-[#ff9a7d]',
  info: 'text-[#cfe4f7]',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (message, type = 'success') => {
      const id = nextId.current;
      nextId.current += 1;
      setToasts((current) => [...current.slice(-3), { id, message, type }]);
      window.setTimeout(() => dismiss(id), 4500);
      return id;
    },
    [dismiss]
  );

  const value = useMemo(
    () => ({
      toast: {
        success: (message) => push(message, 'success'),
        error: (message) => push(message, 'error'),
        info: (message) => push(message, 'info'),
      },
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-[200] flex w-[min(380px,calc(100vw-32px))] flex-col gap-2.5"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] || Info;
          return (
            <div
              key={toast.id}
              className="pointer-events-auto flex animate-[toast-in_0.22s_ease] items-start gap-2.5 rounded-xl border border-white/10 bg-[#0f172a] px-3.5 py-3 font-sans text-[0.84rem] font-medium leading-[1.45] text-white shadow-[var(--shadow-lg)] dark:border-line dark:bg-[#1b2942]"
              role="status"
            >
              <Icon size={19} aria-hidden="true" className={`mt-px flex-none ${ICON_TONE[toast.type] || ICON_TONE.info}`} />
              <span className="min-w-0 flex-1">{toast.message}</span>
              <button
                type="button"
                className="grid size-6 flex-none place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss message"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
