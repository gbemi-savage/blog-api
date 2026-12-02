import { useToast } from "../context/ToastContext";
import "./ToastViewport.css";

function ToastViewport() {
  const { toasts, dismiss } = useToast();

  return (
    <div className="toast-viewport" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast toast-${toast.type}`}
          role={toast.type === "error" ? "alert" : "status"}
        >
          <span className="toast-message">{toast.message}</span>

          <button
            type="button"
            className="toast-close"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

export default ToastViewport;
