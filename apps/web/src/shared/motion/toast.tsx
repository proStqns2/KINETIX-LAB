import { cn } from '@kinetix/ui';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

type Tone = 'info' | 'success' | 'danger';

interface ToastEntry {
  id: number;
  title: string;
  description?: string;
  tone: Tone;
  duration: number;
}

interface ToastApi {
  push: (toast: { title: string; description?: string; tone?: Tone; duration?: number }) => number;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const ICONS: Record<Tone, ReactNode> = {
  info: <Info size={16} aria-hidden="true" className="text-accent-ink" />,
  success: <CircleCheck size={16} aria-hidden="true" className="text-ok" />,
  danger: <CircleAlert size={16} aria-hidden="true" className="text-danger" />,
};

const TONES: Record<Tone, string> = {
  info: 'text-accent-ink',
  success: 'text-ok',
  danger: 'text-danger',
};

/** Notifications empilées, animées à l'entrée et à la sortie. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const [leaving, setLeaving] = useState<number[]>([]);
  const sequence = useRef(0);
  const timers = useRef(new Map<number, number>());

  const dismiss = useCallback((id: number) => {
    setLeaving((current) => (current.includes(id) ? current : [...current, id]));
    const timer = window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
      setLeaving((current) => current.filter((value) => value !== id));
    }, 220);
    timers.current.set(id, timer);
  }, []);

  const push = useCallback<ToastApi['push']>(
    ({ title, description, tone = 'info', duration = 4200 }) => {
      sequence.current += 1;
      const id = sequence.current;
      setToasts((current) => [...current.slice(-3), { id, title, description, tone, duration }]);
      const timer = window.setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
      return id;
    },
    [dismiss],
  );

  useEffect(
    () => () => {
      for (const timer of timers.current.values()) window.clearTimeout(timer);
      timers.current.clear();
    },
    [],
  );

  const api = useMemo<ToastApi>(() => ({ push, dismiss }), [push, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 bottom-4 z-toast flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            data-leaving={leaving.includes(toast.id) ? 'true' : 'false'}
            className="k-toast pointer-events-auto flex items-start gap-3 p-3"
            style={{ ['--k-toast-duration' as string]: `${toast.duration}ms` }}
          >
            <span className="mt-0.5">{ICONS[toast.tone]}</span>
            <div className="min-w-0 flex-1">
              <p className={cn('font-semibold text-sm', TONES[toast.tone])}>{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 break-words text-ink-muted text-xs">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="k-focus-pop rounded px-1 text-ink-faint text-xs hover:text-ink"
            >
              Fermer
            </button>
            <span className={cn('k-toast-progress', TONES[toast.tone])} aria-hidden="true" />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Lève une notification ; sans fournisseur, l'appel est ignoré sans casser la page. */
export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  return (
    context ?? {
      push: () => 0,
      dismiss: () => undefined,
    }
  );
}
