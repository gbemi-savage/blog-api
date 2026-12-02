import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import ToastViewport from "../components/ToastViewport";

const ToastContext = createContext(null);

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used inside ToastProvider.");
  }

  return context;
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const nextId = useRef(0);

  const dismiss = useCallback((id) => {
    const timer = timers.current.get(id);

    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }

    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback((message, options = {}) => {
    if (!message) return;

    const id = ++nextId.current;
    const type = ["success", "error", "warning", "info"].includes(options.type)
      ? options.type
      : "info";
    const duration = options.duration ?? 4000;

    setToasts((current) => [
      ...current,
      { id, message, type },
    ]);

    if (duration > 0) {
      const timer = setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
    }

    return id;
  }, [dismiss]);

  useEffect(() => {
    function handleToastEvent(event) {
      const detail = event.detail;

      if (detail && typeof detail.message === "string") {
        notify(detail.message, {
          type: detail.type,
          duration: detail.duration,
        });
      }
    }

    window.addEventListener("app:toast", handleToastEvent);

    return () => {
      window.removeEventListener("app:toast", handleToastEvent);

      for (const timer of timers.current.values()) {
        clearTimeout(timer);
      }

      timers.current.clear();
    };
  }, [notify]);

  return (
    <ToastContext.Provider value={{ toasts, notify, dismiss }}>
      {children}
      <ToastViewport />
    </ToastContext.Provider>
  );
}
