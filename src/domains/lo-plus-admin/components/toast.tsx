import { useCallback, useState, type ReactNode } from "react";

import { ToastContext, type ToastKind } from "./contexts";

import { Icon } from "./ui";

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

let counter = 0;

/** Notifications éphémères du prototype (toast), 3,6 s à l'écran. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, kind: ToastKind = "good") => {
    const id = ++counter;
    setItems((list) => [...list, { id, message, kind }]);
    window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 3600);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-wrap" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="toast">
            <span
              style={{
                color:
                  t.kind === "good"
                    ? "var(--good)"
                    : t.kind === "warning"
                      ? "var(--warning)"
                      : "var(--critical)",
              }}
            >
              <Icon
                name={t.kind === "good" ? "check" : t.kind === "warning" ? "alert" : "x"}
                size={15}
              />
            </span>{" "}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
