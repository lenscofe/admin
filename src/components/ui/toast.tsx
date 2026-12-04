import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ToastContext, type ToastApi, type ToastTone } from "./toast-context";

interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback<ToastApi["show"]>(
    (message, tone = "info") => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), tone === "error" ? 6000 : 3500);
    },
    [dismiss],
  );

  const api = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4 md:top-auto md:bottom-6"
      >
        {toasts.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => dismiss(t.id)}
            className={cn(
              "pointer-events-auto max-w-[420px] rounded-2xl px-4 py-3 text-left text-sm font-medium shadow-[0_10px_30px_rgba(0,0,0,0.2)]",
              t.tone === "error" ? "bg-red-600 text-white" : "bg-graphite text-white",
            )}
          >
            {t.message}
          </button>
        ))}
      </div>
    </ToastContext>
  );
}
