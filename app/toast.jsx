"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext({ push: () => {} });
export const useToast = () => useContext(ToastContext);

// A small, polite live region. The message is also shown next to the control that caused it,
// so this is a confirmation, never the only place an error appears.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (toast) => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-2), { id, tone: "ok", ...toast }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" data-tone={t.tone} key={t.id}>
            <span className="toast-icon" aria-hidden="true">
              {t.tone === "ok" ? "✓" : "!"}
            </span>
            <span className="toast-msg">{t.message}</span>
            {t.href && (
              <Link className="toast-action" href={t.href} onClick={() => dismiss(t.id)}>
                {t.label ?? "View"}
              </Link>
            )}
            <button type="button" className="toast-x" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
