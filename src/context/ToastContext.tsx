import React, { createContext, useContext, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "info" | "error" | "warning";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = "success", duration = 4500) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setToasts((prev) => [...prev, { id, message, type, duration }]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      
      {/* Toast Notification Container Stack */}
      <div className="fixed bottom-6 right-6 z-[200] flex flex-col gap-3 max-w-sm w-full px-4 sm:px-0 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 40, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95, transition: { duration: 0.2 } }}
              layout
              className="pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/90 backdrop-blur-xl p-4 shadow-xl shadow-black/50 pr-8"
            >
              {/* Type Accent Left Border */}
              <div
                className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                  toast.type === "success"
                    ? "bg-emerald-500"
                    : toast.type === "error"
                    ? "bg-rose-500"
                    : toast.type === "warning"
                    ? "bg-amber-500"
                    : "bg-blue-500"
                }`}
              />
              
              {/* Icon based on Type */}
              <div className="shrink-0 mt-0.5">
                {toast.type === "success" ? (
                  <CheckCircle className="h-5 w-5 text-emerald-400" />
                ) : toast.type === "error" ? (
                  <AlertCircle className="h-5 w-5 text-rose-400" />
                ) : toast.type === "warning" ? (
                  <AlertCircle className="h-5 w-5 text-amber-400" />
                ) : (
                  <Info className="h-5 w-5 text-blue-400" />
                )}
              </div>

              {/* Message Content */}
              <div className="flex-1">
                <p className="font-sans text-xs font-bold text-zinc-100">
                  {toast.type === "success" 
                    ? "Sucesso" 
                    : toast.type === "error"
                    ? "Erro" 
                    : toast.type === "warning"
                    ? "Aviso"
                    : "Informação"}
                </p>
                <p className="font-sans text-[11px] text-zinc-300 mt-0.5 leading-normal">
                  {toast.message}
                </p>
              </div>

              {/* Close Button */}
              <button
                onClick={() => removeToast(toast.id)}
                className="absolute top-3 right-3 p-0.5 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/50 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              {/* Autohide Visual Progress Bar */}
              <motion.div
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: (toast.duration || 4500) / 1000, ease: "linear" }}
                className={`absolute bottom-0 left-0 h-0.5 ${
                  toast.type === "success"
                    ? "bg-emerald-500/40"
                    : toast.type === "error"
                    ? "bg-rose-500/40"
                    : toast.type === "warning"
                    ? "bg-amber-500/40"
                    : "bg-blue-500/40"
                }`}
              />
            </motion.div>
          ))}
        </AnimatePresence>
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
