import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ToastItem } from '../types.ts';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 left-5 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const isError = toast.tone === 'error';
          const isInfo = toast.tone === 'info';
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${
                isError
                  ? 'border-[#722F43]/30 bg-[#F6E6E6] text-[#722F43]'
                  : isInfo
                  ? 'border-[#382A26]/15 bg-[#FBF7F1] text-[#382A26]'
                  : 'border-[#74866A]/35 bg-[#E9EFE6] text-[#2F3E28]'
              }`}
            >
              {isError ? (
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              ) : isInfo ? (
                <Info className="h-4 w-4 mt-0.5 shrink-0 text-[#B9674B]" />
              ) : (
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-[#74866A]" />
              )}
              <p className="text-xs sm:text-sm leading-snug flex-1">{toast.message}</p>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="opacity-65 hover:opacity-100 transition-opacity"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
