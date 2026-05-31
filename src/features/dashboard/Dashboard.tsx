import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { GlassCard, SectionHeader, MetricWidget, ProgressBar, CyberButton } from '@/components/ui';
import { useGlobalStore } from '@/stores/globalStore';
import { NAV_ITEMS } from '@/constants';
import type { ModuleId } from '@/types';

export const Dashboard: React.FC = () => {
  const { setActiveModule, addLog } = useGlobalStore();
  const [metrics, setMetrics] = useState({ cpu: 34, ram: 58, disk: 42, net: 17 });

  useEffect(() => {
    const t = setInterval(() => {
      setMetrics({
        cpu: Math.min(100, Math.max(5, metrics.cpu + (Math.random() - 0.48) * 12)),
        ram: Math.min(100, Math.max(20, metrics.ram + (Math.random() - 0.48) * 6)),
        disk: Math.min(100, Math.max(5, metrics.disk + (Math.random() - 0.48) * 8)),
        net: Math.min(100, Math.max(1, metrics.net + (Math.random() - 0.5) * 10)),
      });
    }, 2000);
    return () => clearInterval(t);
  });

  useEffect(() => {
    addLog({ type: 'success', module: 'SYSTEM', message: 'OS Simulation Platform initialized — Welcome to the lab' });
    addLog({ type: 'info', module: 'SYSTEM', message: 'All 10 simulation modules loaded and ready' });
  }, []);

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {/* Hero banner */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative glass-panel p-6 overflow-hidden"
      >
        <div className="absolute inset-0 grid-bg opacity-50" />
        <div className="relative z-10">
          <div className="font-mono text-xs text-cyan/60 uppercase tracking-widest mb-2">
            ◈ Operating System Simulation Platform
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-100 mb-1 tracking-wider">
            OS SIM <span className="neon-text-cyan">LAB</span>
          </h1>
          <p className="font-body text-sm text-slate-500 max-w-lg">
            Interactive visualization of core OS concepts — processes, scheduling, memory, synchronization, deadlocks, file systems, and containerization.
          </p>
        </div>
        {/* Decorative corner */}
        <div className="absolute top-0 right-0 w-48 h-48 opacity-10"
          style={{
            background: 'radial-gradient(circle at top right, #00f5ff, transparent 70%)',
          }} />
      </motion.div>

      {/* Live system metrics */}
      <div>
        <SectionHeader title="System Metrics" color="#00ff88" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'CPU Usage', value: metrics.cpu, color: '#00ff88' },
            { label: 'RAM Usage', value: metrics.ram, color: '#00f5ff' },
            { label: 'Disk I/O', value: metrics.disk, color: '#ffd60a' },
            { label: 'Network', value: metrics.net, color: '#a855f7' },
          ].map((m, i) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="glass-panel p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-slate-500 uppercase tracking-wider">{m.label}</span>
                <span className="font-display text-lg font-bold" style={{ color: m.color }}>
                  {Math.round(m.value)}%
                </span>
              </div>
              <ProgressBar value={m.value} color={m.color} height="h-1.5" />
            </motion.div>
          ))}
        </div>
      </div>

      {/* Module grid */}
      <div>
        <SectionHeader title="Simulation Modules" subtitle="Click to explore" color="#a855f7" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {NAV_ITEMS.filter(n => n.id !== 'dashboard').map((item, i) => (
            <motion.button
              key={item.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setActiveModule(item.id as ModuleId)}
              className="glass-panel p-4 text-left transition-all duration-200 hover:border-opacity-40 group"
              style={{ '--glow': item.color } as React.CSSProperties}
            >
              <div
                className="text-2xl mb-3 transition-transform duration-200 group-hover:scale-110"
                style={{ color: item.color, filter: `drop-shadow(0 0 6px ${item.color}60)` }}
              >
                {item.icon}
              </div>
              <div className="font-mono text-xs font-bold text-slate-300 mb-1 group-hover:text-white transition-colors">
                {item.label}
              </div>
              <div className="font-mono text-xs text-slate-600 group-hover:text-slate-500 transition-colors">
                {item.description}
              </div>
              <div
                className="mt-3 h-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: `linear-gradient(90deg, ${item.color}, transparent)` }}
              />
            </motion.button>
          ))}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Algorithms', value: '22', color: '#00f5ff' },
          { label: 'Modules', value: '10', color: '#a855f7' },
          { label: 'Visualizations', value: '35+', color: '#00ff88' },
          { label: 'Simulations', value: '∞', color: '#ffd60a' },
        ].map((s, i) => (
          <MetricWidget key={s.label} label={s.label} value={s.value} color={s.color} />
        ))}
      </div>
    </div>
  );
};
