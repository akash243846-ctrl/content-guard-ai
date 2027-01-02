import type { ReactNode } from 'react';
import { StudioHeader } from '../components/StudioHeader';
import { WorkspaceAmbientStage } from '../components/WorkspaceAmbientStage';

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#171513] text-[#EDE3D5]">
      {/* Persistent Route-Aware Multi-Layer Cursor-Reactive Studio Stage */}
      <WorkspaceAmbientStage />

      <div className="relative z-10 flex min-h-screen w-full flex-col">
        <StudioHeader />
        <main className="flex-1 pb-16">{children}</main>
      </div>
    </div>
  );
}
