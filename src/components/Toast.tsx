"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type Toast = {
  id: number;
  message: string;
  tone: "default" | "success" | "error";
  action?: { label: string; href: string };
};

type ToastApi = {
  toast: (
    message: string,
    opts?: { tone?: Toast["tone"]; action?: Toast["action"] },
  ) => void;
};

const ToastContext = createContext<ToastApi>({ toast: () => {} });

export const useToast = () => useContext(ToastContext);

let seq = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback<ToastApi["toast"]>((message, opts) => {
    const item: Toast = {
      id: ++seq,
      message,
      tone: opts?.tone ?? "default",
      action: opts?.action,
    };
    setToasts((current) => [...current.slice(-2), item]);
    setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== item.id));
    }, 4200);
  }, []);

  const api = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col items-center gap-2 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-rise pointer-events-auto flex max-w-[min(28rem,100%)] items-center gap-3 rounded-full border border-line bg-surface-2 py-2.5 pr-2.5 pl-4 text-[13.5px] shadow-pop"
          >
            <span
              aria-hidden
              className={`size-1.5 shrink-0 rounded-full ${
                t.tone === "error"
                  ? "bg-rose"
                  : t.tone === "success"
                    ? "bg-mint"
                    : "bg-accent"
              }`}
            />
            <span className="min-w-0 flex-1 truncate">{t.message}</span>
            {t.action ? (
              <a
                href={t.action.href}
                className="shrink-0 rounded-full bg-ink px-3 py-1 text-[12.5px] font-semibold text-canvas transition hover:opacity-85"
              >
                {t.action.label}
              </a>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
