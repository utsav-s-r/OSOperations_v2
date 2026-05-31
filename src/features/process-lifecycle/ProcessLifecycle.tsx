import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useProcessStore } from '@/stores/processStore';
import { useGlobalStore } from '@/stores/globalStore';
import {
  GlassCard, SectionHeader, CyberButton, StatusBadge,
  NumberInput, MetricWidget, ProcessColorDot, EmptyState, Tooltip,
} from '@/components/ui';
import { STATE_COLORS } from '@/constants';
import { cn, generateRandomRegisters } from '@/utils';
import type { Process, ProcessState } from '@/types';

const STATE_TRANSITIONS: Record<ProcessState, ProcessState[]> = {
  new: ['ready'],
  ready: ['running'],
  running: ['waiting', 'terminated', 'ready'],
  waiting: ['ready'],
  terminated: [],
};

export const ProcessLifecycle: React.FC = () => {
  const { processes, selectedProcessId, addProcess, removeProcess, updateProcessState, selectProcess, randomizeProcesses, clearProcesses, loadDefaultProcesses } = useProcessStore();
  const { addLog } = useGlobalStore();
  const selectedProcess = processes.find(p => p.id === selectedProcessId);

  const [newProc, setNewProc] = useState({ name: '', arrival: 0, burst: 5, priority: 1 });

  const handleAdd = () => {
    if (!newProc.name.trim()) return;
    addProcess(newProc.name.trim(), newProc.arrival, newProc.burst, newProc.priority);
    setNewProc({ name: '', arrival: 0, burst: 5, priority: 1 });
  };

  const handleTransition = (proc: Process, to: ProcessState) => {
    updateProcessState(proc.id, to);
    addLog({
      type: to === 'running' ? 'success' : to === 'terminated' ? 'info' : 'info',
      module: 'PROCESS',
      message: `${proc.name} (PID ${proc.pid}): ${proc.state.toUpperCase()} → ${to.toUpperCase()}`,
    });
  };

  const byState = (s: ProcessState) => processes.filter(p => p.state === s);

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionHeader
          title="Process Lifecycle"
          subtitle="Visualize process state transitions"
          color="#a855f7"
        />
        <div className="flex gap-2">
          <CyberButton size="sm" variant="ghost" onClick={loadDefaultProcesses}>Defaults</CyberButton>
          <CyberButton size="sm" variant="violet" onClick={randomizeProcesses}>⚄ Random</CyberButton>
          <CyberButton size="sm" variant="ghost" onClick={clearProcesses}>Clear</CyberButton>
        </div>
      </div>

      {/* State machine diagram */}
      <StateDiagram byState={byState} onTransition={handleTransition} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Add process form */}
        <GlassCard className="p-4 space-y-3">
          <SectionHeader title="Spawn Process" color="#00f5ff" />
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="font-mono text-xs text-slate-500 uppercase tracking-wider block mb-1">Name</label>
              <input
                type="text"
                value={newProc.name}
                onChange={e => setNewProc(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. chrome"
                className="w-full bg-surface border border-border/60 rounded px-3 py-2 font-mono text-sm text-slate-200
                  focus:outline-none focus:border-cyan/60 focus:shadow-[0_0_8px_rgba(0,245,255,0.2)] transition-all"
              />
            </div>
            <NumberInput label="Arrival" value={newProc.arrival} min={0}
              onChange={e => setNewProc(p => ({ ...p, arrival: +e.target.value }))} />
            <NumberInput label="Burst" value={newProc.burst} min={1}
              onChange={e => setNewProc(p => ({ ...p, burst: +e.target.value }))} />
            <NumberInput label="Priority (1=high)" value={newProc.priority} min={1} max={10}
              onChange={e => setNewProc(p => ({ ...p, priority: +e.target.value }))} />
          </div>
          <CyberButton variant="cyan" className="w-full justify-center" onClick={handleAdd}>
            + Spawn Process
          </CyberButton>
        </GlassCard>

        {/* Process list */}
        <GlassCard className="p-4">
          <SectionHeader title={`Processes (${processes.length})`} color="#a855f7" />
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {processes.length === 0 ? (
              <EmptyState message="No processes — spawn one" icon="◈" />
            ) : (
              processes.map(proc => (
                <ProcessListItem
                  key={proc.id}
                  proc={proc}
                  selected={selectedProcessId === proc.id}
                  onSelect={() => selectProcess(proc.id === selectedProcessId ? null : proc.id)}
                  onTransition={handleTransition}
                  onRemove={() => removeProcess(proc.id)}
                />
              ))
            )}
          </div>
        </GlassCard>

        {/* PCB Inspector */}
        <GlassCard className="p-4">
          <SectionHeader title="PCB Inspector" subtitle="Process Control Block" color="#00ff88" />
          {selectedProcess ? (
            <PCBView process={selectedProcess} />
          ) : (
            <EmptyState message="Select a process to inspect" icon="▦" />
          )}
        </GlassCard>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {(['new', 'ready', 'running', 'waiting', 'terminated'] as ProcessState[]).map(s => (
          <MetricWidget
            key={s}
            label={s}
            value={byState(s).length}
            color={STATE_COLORS[s]}
          />
        ))}
      </div>
    </div>
  );
};

// ── State Diagram ──────────────────────────────────────────
const StateDiagram: React.FC<{
  byState: (s: ProcessState) => Process[];
  onTransition: (p: Process, to: ProcessState) => void;
}> = ({ byState, onTransition }) => {
  const states: ProcessState[] = ['new', 'ready', 'running', 'waiting', 'terminated'];

  return (
    <GlassCard className="p-5">
      <SectionHeader title="State Transition Diagram" color="#00f5ff" />
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
        {states.map((state, i) => (
          <React.Fragment key={state}>
            <StateNode
              state={state}
              processes={byState(state)}
              onTransition={onTransition}
            />
            {i < states.length - 1 && (
              <div className="flex-shrink-0 flex flex-col items-center gap-1">
                {/* Arrow */}
                <div className="w-10 h-px" style={{
                  background: `linear-gradient(90deg, ${STATE_COLORS[state]}60, ${STATE_COLORS[states[i+1]]}60)`
                }} />
                <span className="font-mono text-xs text-slate-700">→</span>
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </GlassCard>
  );
};

const StateNode: React.FC<{
  state: ProcessState;
  processes: Process[];
  onTransition: (p: Process, to: ProcessState) => void;
}> = ({ state, processes, onTransition }) => {
  const color = STATE_COLORS[state];

  return (
    <div className="flex flex-col items-center gap-2 min-w-[100px]">
      {/* Node */}
      <div
        className="w-20 h-20 rounded-full flex flex-col items-center justify-center border-2 transition-all duration-300"
        style={{
          borderColor: `${color}60`,
          background: `radial-gradient(circle, ${color}15, ${color}05)`,
          boxShadow: processes.length > 0 ? `0 0 20px ${color}30` : 'none',
        }}
      >
        <span className="font-display text-xs font-bold" style={{ color }}>
          {state.toUpperCase()}
        </span>
        {processes.length > 0 && (
          <motion.span
            key={processes.length}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="font-mono text-lg font-bold mt-0.5"
            style={{ color }}
          >
            {processes.length}
          </motion.span>
        )}
      </div>

      {/* Process chips in state */}
      <div className="flex flex-wrap gap-1 justify-center max-w-[110px]">
        <AnimatePresence>
          {processes.slice(0, 3).map(proc => (
            <motion.div
              key={proc.id}
              layout
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="relative group/chip"
            >
              <div
                className="px-1.5 py-0.5 rounded font-mono text-xs font-bold cursor-pointer"
                style={{
                  background: `${proc.color}20`,
                  border: `1px solid ${proc.color}50`,
                  color: proc.color,
                }}
              >
                {proc.name}
              </div>
              {/* Transition dropdown */}
              {STATE_TRANSITIONS[state].length > 0 && (
                <div className="absolute top-full mt-1 left-0 z-20 bg-panel border border-border/60 rounded shadow-xl
                  hidden group-hover/chip:block min-w-[100px]">
                  {STATE_TRANSITIONS[state].map(to => (
                    <button
                      key={to}
                      onClick={() => onTransition(proc, to)}
                      className="w-full px-2 py-1.5 text-left font-mono text-xs hover:bg-surface/60 transition-colors"
                      style={{ color: STATE_COLORS[to] }}
                    >
                      → {to.toUpperCase()}
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {processes.length > 3 && (
          <span className="font-mono text-xs text-slate-600">+{processes.length - 3}</span>
        )}
      </div>
    </div>
  );
};

// ── Process List Item ──────────────────────────────────────
const ProcessListItem: React.FC<{
  proc: Process;
  selected: boolean;
  onSelect: () => void;
  onTransition: (p: Process, to: ProcessState) => void;
  onRemove: () => void;
}> = ({ proc, selected, onSelect, onTransition, onRemove }) => (
  <motion.div
    layout
    onClick={onSelect}
    className={cn(
      'flex items-center gap-2 p-2 rounded cursor-pointer transition-all duration-200',
      selected
        ? 'bg-surface border border-border/60'
        : 'hover:bg-surface/40 border border-transparent'
    )}
  >
    <ProcessColorDot color={proc.color} />
    <div className="flex-1 min-w-0">
      <div className="font-mono text-xs font-bold text-slate-300">{proc.name}</div>
      <div className="font-mono text-xs text-slate-600">PID {proc.pid} · B:{proc.burstTime}</div>
    </div>
    <StatusBadge state={proc.state} showDot={false} />
    <button
      onClick={(e) => { e.stopPropagation(); onRemove(); }}
      className="text-slate-600 hover:text-red-neon transition-colors font-mono text-xs"
    >
      ✕
    </button>
  </motion.div>
);

// ── PCB View ───────────────────────────────────────────────
const PCBView: React.FC<{ process: Process }> = ({ process: p }) => (
  <div className="space-y-2 font-mono text-xs">
    {[
      { label: 'PID', value: p.pid, color: '#00f5ff' },
      { label: 'State', value: p.state.toUpperCase(), color: STATE_COLORS[p.state] },
      { label: 'Priority', value: p.priority, color: '#a855f7' },
      { label: 'Burst Time', value: p.burstTime, color: '#ffd60a' },
      { label: 'Remaining', value: p.remainingTime, color: '#ff6b35' },
      { label: 'Memory', value: `${p.memorySize} MB`, color: '#00ff88' },
    ].map(row => (
      <div key={row.label} className="flex items-center justify-between py-1 border-b border-border/20">
        <span className="text-slate-500">{row.label}</span>
        <span style={{ color: row.color }}>{row.value}</span>
      </div>
    ))}
    <div className="mt-2 pt-2">
      <div className="text-slate-500 mb-1.5">Registers</div>
      <div className="grid grid-cols-2 gap-1">
        {Object.entries(p.registers).map(([reg, val]) => (
          <div key={reg} className="flex justify-between bg-surface/60 px-2 py-0.5 rounded">
            <span className="text-slate-500">{reg.toUpperCase()}:</span>
            <span className="text-cyan/80">0x{val.toString(16).padStart(4, '0').toUpperCase()}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);
