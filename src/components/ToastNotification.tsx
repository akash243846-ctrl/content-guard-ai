import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import type { ToastMessage } from '../types';

const TOAST_CONFIG: Record<
  ToastMessage['variant'],
  { icon: typeof CheckCircle2; accent: string; iconColor: string }
> = {
  success: {
    icon: CheckCircle2,
    accent: 'border-l-4 border-l-emerald-500',
    iconColor: 'text-emerald-400',
  },
  warning: {
    icon: AlertTriangle,
    accent: 'border-l-4 border-l-[#D2AA77]',
    iconColor: 'text-[#D2AA77]',
  },
  error: {
    icon: XCircle,
    accent: 'border-l-4 border-l-red-500',
    iconColor: 'text-red-400',
  },
  info: {
    icon: Info,
    accent: 'border-l-4 border-l-[#D2AA77]',
    iconColor: 'text-[#D2AA77]',
  },
};

export function ToastNotificationContainer() {
  const { toasts, dismissToast } = useAppContext();

  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 pointer-events-none"
      role="region"
      aria-label="Notifications"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const cfg = TOAST_CONFIG[toast.variant];
          const Icon = cfg.icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border border-[#EDE3D5]/16 bg-[#1E1B18] p-4 shadow-2xl shadow-black/50 ${cfg.accent}`}
            >
              <Icon
                className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.iconColor}`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#EDE3D5]">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-[#C8B9A6]">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-lg p-1 text-[#C8B9A6] transition-colors hover:bg-[#272320] hover:text-[#EDE3D5]"
                aria-label="Dismiss notification"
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
