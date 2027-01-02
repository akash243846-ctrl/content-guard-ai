import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { modalBackdropVariants, modalPanelVariants } from '../animations/variants';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeMap = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cg-modal-title"
        >
          <motion.div
            variants={modalBackdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />

          <motion.div
            variants={modalPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={`relative z-10 w-full ${sizeMap[size]} overflow-hidden rounded-2xl border border-[#EDE3D5]/16 bg-[#1E1B18] shadow-2xl shadow-black/60`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EDE3D5]/10 bg-[#171513] px-6 py-4">
              <div>
                <h2
                  id="cg-modal-title"
                  className="text-base font-bold text-[#EDE3D5] sm:text-lg"
                >
                  {title}
                </h2>
                {description && (
                  <p className="mt-0.5 text-xs text-[#C8B9A6] sm:text-sm">
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[#C8B9A6] transition-colors hover:bg-[#272320] hover:text-[#EDE3D5]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-y-auto px-6 py-5">
              {children}
            </div>

            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#EDE3D5]/10 bg-[#171513] px-6 py-3.5">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
