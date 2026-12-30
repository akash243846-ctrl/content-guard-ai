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
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#F1F5F9] pb-3.5">
        <div className="flex items-center gap-2.5">
          {icon && (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F1F5F9] text-[#2563EB]">
              {icon}
            </div>
          )}
          <div>
            <h3 className="text-sm font-bold text-[#0F172A] sm:text-base">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[#64748B]">{subtitle}</p>
            )}
          </div>
        </div>
        {headerAction}
      </div>
      {children}
    </GlassCard>
  );
}
