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
    accent: 'border-l-4 border-l-[#16A34A]',
    iconColor: 'text-[#16A34A]',
  },
  warning: {
    icon: AlertTriangle,
    accent: 'border-l-4 border-l-[#D97706]',
    iconColor: 'text-[#D97706]',
  },
  error: {
    icon: XCircle,
    accent: 'border-l-4 border-l-[#DC2626]',
    iconColor: 'text-[#DC2626]',
  },
  info: {
    icon: Info,
    accent: 'border-l-4 border-l-[#2563EB]',
    iconColor: 'text-[#2563EB]',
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
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xl shadow-slate-900/10 ${cfg.accent}`}
            >
              <Icon
                className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.iconColor}`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#0F172A]">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-lg p-1 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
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
