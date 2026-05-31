import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useGlobalStore } from '@/stores/globalStore';
import { SpeedControl } from '@/components/ui';
import { NAV_ITEMS } from '@/constants';

export const Navbar: React.FC = () => {
  const {
    activeModule, simulation, setStatus, resetSimulation,
    setSpeed, toggleAnalytics,
  } = useGlobalStore();

  const [cpuUsage, setCpuUsage] = useState(0);
  const [ramUsage, setRamUsage] = useState(0);

  // Fake live metrics
  useEffect(() => {
    const interval = setInterval(() => {
      setCpuUsage(prev => Math.min(100, Math.max(0, prev + (Math.random() - 0.45) * 15)));
      setRamUsage(prev => Math.min(100, Math.max(20, prev + (Math.random() - 0.48) * 8)));
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  const activeItem = NAV_ITEMS.find(n => n.id === activeModule);

  return (
    <header className="flex items-center gap-4 px-4 h-12 bg-panel/90 border-b border-border/50 flex-shrink-0">
      {/* Module name */}
      <div className="flex items-center gap-2 min-w-0">
        {activeItem && (
          <>
            <span className="text-sm" style={{ color: activeItem.color }}>
              {activeItem.icon}
            </span>
            <span className="font-display text-xs font-bold uppercase tracking-widest text-slate-300 truncate">
              {activeItem.label}
            </span>
          </>
        )}
      </div>

      <div className="flex-1" />

      {/* CPU mini-graph */}
      <div className="hidden md:flex items-center gap-2">
        <MiniMetric label="CPU" value={cpuUsage} color="#00ff88" />
        <MiniMetric label="RAM" value={ramUsage} color="#00f5ff" />
      </div>

      {/* Simulation clock */}
      <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded bg-surface/60 border border-border/40">
        <span className="font-mono text-xs text-slate-500">T=</span>
        <motion.span
          key={simulation.clock}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-mono text-xs text-cyan font-bold"
        >
          {simulation.clock.toString().padStart(4, '0')}
        </motion.span>
      </div>

      {/* Speed */}
      <SpeedControl speed={simulation.speed} onChange={setSpeed} />

      {/* Sim status */}
      <SimStatusIndicator status={simulation.status} />

      {/* Actions */}
      <div className="flex items-center gap-1">
        <NavAction
          icon="↺"
          title="Reset simulation"
          onClick={resetSimulation}
          color="#ff6b35"
        />
        <NavAction
          icon="▦"
          title="Toggle analytics"
          onClick={toggleAnalytics}
          color="#a855f7"
        />
      </div>
    </header>
  );
};

const MiniMetric: React.FC<{ label: string; value: number; color: string }> = ({
  label, value, color,
}) => (
  <div className="flex items-center gap-1.5">
    <span className="font-mono text-xs text-slate-500">{label}</span>
    <div className="w-16 h-1 bg-surface rounded-full overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
    </div>
    <span className="font-mono text-xs" style={{ color }}>
      {Math.round(value)}%
    </span>
  </div>
);

const SimStatusIndicator: React.FC<{ status: string }> = ({ status }) => {
  const config = {
    idle: { color: '#475569', label: 'IDLE' },
    running: { color: '#00ff88', label: 'RUNNING' },
    paused: { color: '#ffd60a', label: 'PAUSED' },
    completed: { color: '#00f5ff', label: 'DONE' },
  }[status] ?? { color: '#475569', label: 'IDLE' };

  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-surface/60 border border-border/40">
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{
          background: config.color,
          boxShadow: `0 0 6px ${config.color}`,
          animation: status === 'running' ? 'pulse 1s infinite' : 'none',
        }}
      />
      <span className="font-mono text-xs" style={{ color: config.color }}>{config.label}</span>
    </div>
  );
};

const NavAction: React.FC<{
  icon: string; title: string; onClick: () => void; color: string;
}> = ({ icon, title, onClick, color }) => (
  <button
    onClick={onClick}
    title={title}
    className="w-8 h-8 flex items-center justify-center rounded text-slate-500 hover:text-slate-200
      hover:bg-surface/60 transition-all duration-200 font-mono text-sm"
    style={{ '--hover-color': color } as React.CSSProperties}
  >
    {icon}
  </button>
);
