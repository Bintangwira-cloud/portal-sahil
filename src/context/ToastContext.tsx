"use client";

import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
  duration?: number;
}

interface ToastContextType {
  showToast: (type: ToastType, message: string, title?: string, duration?: number) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastType, message: string, title?: string, duration: number = 3500) => {
      const id = Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      const newToast: ToastItem = { id, type, message, title, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const success = useCallback((message: string, title?: string) => showToast("success", message, title), [showToast]);
  const error = useCallback((message: string, title?: string) => showToast("error", message, title), [showToast]);
  const warning = useCallback((message: string, title?: string) => showToast("warning", message, title), [showToast]);
  const info = useCallback((message: string, title?: string) => showToast("info", message, title), [showToast]);

  const contextValue = useMemo(
    () => ({ showToast, success, error, warning, info, removeToast }),
    [showToast, success, error, warning, info, removeToast]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      <div
        aria-live="polite"
        className="fixed top-6 left-1/2 -translate-x-1/2 z-[999999] flex flex-col items-center gap-2 pointer-events-none px-4 max-w-md w-full"
      >
        {toasts.map((toast) => {
          let borderClass = "border-m3-outline";
          let icon = <Info className="w-4 h-4 text-m3-primary shrink-0" strokeWidth={1.5} />;

          if (toast.type === "success") {
            borderClass = "border-m3-secondary/40";
            icon = <CheckCircle2 className="w-4 h-4 text-m3-secondary shrink-0" strokeWidth={1.5} />;
          } else if (toast.type === "error") {
            borderClass = "border-m3-error/40";
            icon = <AlertCircle className="w-4 h-4 text-m3-error shrink-0" strokeWidth={1.5} />;
          } else if (toast.type === "warning") {
            borderClass = "border-m3-tertiary/40";
            icon = <AlertTriangle className="w-4 h-4 text-m3-tertiary shrink-0" strokeWidth={1.5} />;
          }

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 w-full p-4 rounded-xl bg-m3-surface text-m3-onSurface border ${borderClass} shadow-m3-2 transition-[opacity,transform] duration-200 ease-academic`}
              role="alert"
            >
              <div className="mt-0.5">{icon}</div>

              <div className="flex-1 min-w-0">
                {toast.title && (
                  <h4 className="font-semibold text-sm leading-snug mb-0.5 text-m3-onSurface">
                    {toast.title}
                  </h4>
                )}
                <p className="text-xs text-m3-onSurfaceVariant font-normal leading-relaxed break-words">
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-m3-onSurfaceVariant hover:text-m3-onSurface p-1 -mr-1 rounded-lg transition-colors duration-150 ease-academic cursor-pointer"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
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
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}
