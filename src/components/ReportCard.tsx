import type { ReactNode } from 'react';
import { GlassCard } from './GlassCard';

interface ReportCardProps {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  headerAction?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ReportCard({
  title,
  subtitle,
  icon,
  headerAction,
  children,
  className = '',
}: ReportCardProps) {
  return (
    <GlassCard className={className} padding="md">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#EDE3D5]/10 pb-3.5">
        <div className="flex items-center gap-2.5">
          {icon && (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#EDE3D5]/12 bg-[#26221D] text-[#D2AA77]">
              {icon}
            </div>
          )}
          <div>
            <h3 className="text-sm font-bold text-[#EDE3D5] sm:text-base">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[#C8B9A6]">{subtitle}</p>
            )}
          </div>
        </div>
        {headerAction}
      </div>
      {children}
    </GlassCard>
  );
}
