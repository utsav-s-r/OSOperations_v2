import React, { Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { useGlobalStore } from '@/stores/globalStore';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';
import { LogPanel } from '@/components/layout/LogPanel';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { ProcessLifecycle } from '@/features/process-lifecycle/ProcessLifecycle';
import { CpuScheduling } from '@/features/cpu-scheduling/CpuScheduling';
import { Synchronization } from '@/features/synchronization/Synchronization';
import { Deadlock } from '@/features/deadlock/Deadlock';
import { MemoryAllocation } from '@/features/memory/MemoryAllocation';
import { Paging } from '@/features/paging/Paging';
import { PageReplacement } from '@/features/page-replacement/PageReplacement';
import { FileSystem } from '@/features/filesystem/FileSystem';
import { DiskScheduling } from '@/features/disk-scheduling/DiskScheduling';
import type { ModuleId } from '@/types';

const MODULE_MAP: Record<ModuleId, React.FC> = {
  'dashboard': Dashboard,
  'process-lifecycle': ProcessLifecycle,
  'cpu-scheduling': CpuScheduling,
  'synchronization': Synchronization,
  'deadlock': Deadlock,
  'memory': MemoryAllocation,
  'paging': Paging,
  'page-replacement': PageReplacement,
  'filesystem': FileSystem,
  'disk-scheduling': DiskScheduling,
};

export const App: React.FC = () => {
  const { activeModule } = useGlobalStore();
  const ActiveModule = MODULE_MAP[activeModule] ?? Dashboard;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-void">
      <div className="fixed inset-0 grid-bg pointer-events-none z-0" />
      <div className="fixed inset-0 pointer-events-none z-0"
        style={{ background: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(0,245,255,0.05) 0%, transparent 70%)' }}
      />
      <div className="fixed bottom-0 left-0 right-0 h-32 pointer-events-none z-0"
        style={{ background: 'linear-gradient(to top, rgba(168,85,247,0.03), transparent)' }}
      />

      <div className="relative z-10 flex-shrink-0">
        <Navbar />
      </div>

      <div className="flex flex-1 overflow-hidden relative z-10 min-h-0">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <PanelGroup direction="vertical" className="flex-1 min-h-0">
            <Panel defaultSize={72} minSize={40}>
              <div className="h-full overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeModule}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
                    className="h-full"
                  >
                    <Suspense fallback={<LoadingSpinner />}>
                      <ActiveModule />
                    </Suspense>
                  </motion.div>
                </AnimatePresence>
              </div>
            </Panel>

            <PanelResizeHandle className="group h-1.5 relative flex items-center justify-center cursor-row-resize">
              <div className="absolute inset-0 bg-border/30 group-hover:bg-cyan/20 transition-colors duration-200" />
              <div className="relative z-10 flex gap-1">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="w-1 h-1 rounded-full bg-border/60 group-hover:bg-cyan/40 transition-colors" />
                ))}
              </div>
            </PanelResizeHandle>

            <Panel defaultSize={28} minSize={10} maxSize={50}>
              <LogPanel />
            </Panel>
          </PanelGroup>
        </div>
      </div>
    </div>
  );
};

const LoadingSpinner: React.FC = () => (
  <div className="h-full flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-transparent animate-spin"
        style={{ borderTopColor: '#00f5ff', borderRightColor: 'rgba(0,245,255,0.15)' }} />
      <span className="font-mono text-xs text-slate-500 uppercase tracking-widest">Loading module…</span>
    </div>
  </div>
);
