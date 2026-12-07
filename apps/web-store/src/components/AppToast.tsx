import React, { useState, useEffect } from 'react';
import { LogOut, CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import './AppToast.css';

export interface AppToastData {
  id: string;
  type?: 'success' | 'info' | 'warning' | 'error';
  title: string;
  message: string;
  duration?: number;
  icon?: 'logout' | 'check' | 'info' | 'warning' | 'error';
}

export function showAppToast(options: Omit<AppToastData, 'id'>) {
  const event = new CustomEvent('app_toast', {
    detail: {
      ...options,
      id: `toast_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    },
  });
  window.dispatchEvent(event);
}

export const AppToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<AppToastData[]>([]);
  const [closingIds, setClosingIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const customEvent = e as CustomEvent<AppToastData>;
      if (!customEvent.detail) return;

      const newToast = customEvent.detail;
      setToasts((prev) => [...prev.slice(-3), newToast]); // Keep at most 4 toasts

      const dur = newToast.duration || 4200;

      // Start closing animation 300ms before removing
      setTimeout(() => {
        setClosingIds((prev) => ({ ...prev, [newToast.id]: true }));
      }, dur - 320);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
        setClosingIds((prev) => {
          const next = { ...prev };
          delete next[newToast.id];
          return next;
        });
      }, dur);
    };

    window.addEventListener('app_toast', handleToastEvent);
    return () => window.removeEventListener('app_toast', handleToastEvent);
  }, []);

  const handleDismiss = (id: string) => {
    setClosingIds((prev) => ({ ...prev, [id]: true }));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      setClosingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 280);
  };

  if (toasts.length === 0) return null;

  return (
    <div className="app-toast-container" role="region" aria-live="polite">
      {toasts.map((toast) => {
        const isClosing = closingIds[toast.id];
        const toastType = toast.type || 'success';
        const dur = toast.duration || 4200;

        return (
          <div
            key={toast.id}
            className={`app-toast-card type-${toastType} ${isClosing ? 'app-toast-closing' : ''}`}
          >
            <div className="app-toast-body">
              <div className="app-toast-left">
                <div className="app-toast-icon-circle">
                  {toast.icon === 'logout' ? (
                    <LogOut size={18} />
                  ) : toastType === 'error' ? (
                    <XCircle size={18} />
                  ) : toastType === 'warning' ? (
                    <AlertTriangle size={18} />
                  ) : toastType === 'info' ? (
                    <Info size={18} />
                  ) : (
                    <CheckCircle2 size={18} />
                  )}
                </div>
                <div className="app-toast-content">
                  <div className="app-toast-title">{toast.title}</div>
                  <div className="app-toast-desc">{toast.message}</div>
                </div>
              </div>
              <button
                type="button"
                className="app-toast-close-btn"
                onClick={() => handleDismiss(toast.id)}
                title="Dismiss"
              >
                <X size={16} />
              </button>
            </div>
            <div className="app-toast-progress-track">
              <div
                className="app-toast-progress-bar"
                style={{
                  animation: `appToastBarFlow 2s linear infinite`,
                  transition: `transform ${dur}ms linear`,
                  transform: isClosing ? 'scaleX(0)' : 'scaleX(1)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
