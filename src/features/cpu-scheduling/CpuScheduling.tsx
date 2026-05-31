import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSchedulingStore, type ProcessInput } from '@/stores/schedulingStore';
import {
  GlassCard, SectionHeader, CyberButton, MetricWidget,
  NumberInput, ProcessColorDot, EmptyState, SpeedControl,
} from '@/components/ui';
import { cn, generateId } from '@/utils';
import type { SchedulingAlgorithm, GanttEntry } from '@/types';

const ALGOS: { id: SchedulingAlgorithm; label: string; desc: string }[] = [
  { id: 'FCFS', label: 'FCFS', desc: 'First Come First Served' },
  { id: 'SJF', label: 'SJF', desc: 'Shortest Job First' },
  { id: 'SRTF', label: 'SRTF', desc: 'Shortest Remaining Time' },
  { id: 'RoundRobin', label: 'RR', desc: 'Round Robin' },
  { id: 'Priority', label: 'Priority', desc: 'Priority Scheduling' },
  { id: 'MultilevelQueue', label: 'MLQ', desc: 'Multilevel Queue' },
];

const COLORS = ['#00f5ff','#a855f7','#00ff88','#ff6b35','#ffd60a','#ff2d55','#38bdf8','#fb7185','#4ade80','#facc15'];

export const CpuScheduling: React.FC = () => {
  const {
    config, inputProcesses, ganttChart, metrics, stepIndex, allSteps,
    setAlgorithm, setQuantum, addInputProcess, removeInputProcess,
    updateInputProcess, randomizeInputs, runSimulation, stepForward, reset,
  } = useSchedulingStore();

  const [comparing, setComparing] = useState(false);
  const [compareResults, setCompareResults] = useState<{ algo: string; metrics: ReturnType<typeof calcMetrics> }[]>([]);

  function calcMetrics(gantt: GanttEntry[], inputs: ProcessInput[]) {
    if (gantt.length === 0) return null;
    let tw = 0, tta = 0, tr = 0;
    for (const p of inputs) {
      const bars = gantt.filter(g => g.processId === p.id);
      if (!bars.length) continue;
      const finish = bars[bars.length - 1].end;
      const start = bars[0].start;
      tw += Math.max(0, finish - p.arrivalTime - p.burstTime);
      tta += finish - p.arrivalTime;
      tr += Math.max(0, start - p.arrivalTime);
    }
    const n = inputs.length || 1;
    const total = gantt[gantt.length - 1].end || 1;
    const busy = gantt.reduce((s, g) => s + (g.end - g.start), 0);
    return {
      avgWait: (tw / n).toFixed(2),
      avgTA: (tta / n).toFixed(2),
      avgResp: (tr / n).toFixed(2),
      util: ((busy / total) * 100).toFixed(1),
    };
  }

  const handleCompare = () => {
    // Run all algos headlessly
    setComparing(true);
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <SectionHeader title="CPU Scheduling" subtitle="Gantt chart & algorithm simulation" color="#00ff88" />
        <div className="flex gap-2">
          <CyberButton size="sm" variant="ghost" onClick={randomizeInputs}>⚄ Random</CyberButton>
          <CyberButton size="sm" variant="ghost" onClick={reset}>↺ Reset</CyberButton>
        </div>
      </div>

      {/* Algorithm selector */}
      <GlassCard className="p-4">
        <SectionHeader title="Algorithm" color="#00f5ff" />
        <div className="flex flex-wrap gap-2">
          {ALGOS.map(a => (
            <button
              key={a.id}
              onClick={() => setAlgorithm(a.id)}
              className={cn(
                'px-3 py-1.5 rounded border font-mono text-xs font-bold uppercase tracking-wider transition-all duration-200',
                config.algorithm === a.id
                  ? 'bg-green-neon/20 border-green-neon/60 text-green-neon shadow-glow-green'
                  : 'bg-transparent border-border/40 text-slate-500 hover:border-border hover:text-slate-300'
              )}
              title={a.desc}
            >
              {a.label}
            </button>
          ))}
          {config.algorithm === 'RoundRobin' && (
            <div className="flex items-center gap-2 ml-2">
              <span className="font-mono text-xs text-slate-500">Quantum:</span>
              <input
                type="number"
                min={1}
                value={config.quantum}
                onChange={e => setQuantum(+e.target.value)}
                className="w-16 bg-surface border border-border/60 rounded px-2 py-1 font-mono text-xs text-cyan
                  focus:outline-none focus:border-cyan/60"
              />
            </div>
          )}
        </div>
      </GlassCard>

      {/* Process input table */}
      <GlassCard className="p-4">
        <SectionHeader title={`Process Table (${inputProcesses.length})`} color="#a855f7">
          <CyberButton size="sm" variant="violet" onClick={() => {
            const idx = inputProcesses.length;
            addInputProcess({
              id: generateId('inp'),
              name: `P${idx + 1}`,
              arrivalTime: 0,
              burstTime: 4,
              priority: 1,
              color: COLORS[idx % COLORS.length],
            });
          }}>+ Add</CyberButton>
        </SectionHeader>

        <div className="overflow-x-auto">
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="text-slate-500 border-b border-border/30">
                <th className="text-left pb-2 pr-2">#</th>
                <th className="text-left pb-2 pr-2">Name</th>
                <th className="text-right pb-2 pr-4">Arrival</th>
                <th className="text-right pb-2 pr-4">Burst</th>
                <th className="text-right pb-2 pr-4">Priority</th>
                <th className="text-right pb-2"></th>
              </tr>
            </thead>
            <tbody>
              {inputProcesses.map((p, i) => (
                <ProcessInputRow
                  key={p.id}
                  process={p}
                  index={i}
                  onChange={(field, val) => updateInputProcess(p.id, field, val)}
                  onRemove={() => removeInputProcess(p.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Controls */}
      <div className="flex gap-2 flex-wrap">
        <CyberButton variant="cyan" glow onClick={runSimulation}>▶ Run All</CyberButton>
        <CyberButton variant="ghost" onClick={stepForward}>
          ▷ Step ({stepIndex}/{allSteps.length || '?'})
        </CyberButton>
        <CyberButton variant="ghost" onClick={reset}>↺ Reset</CyberButton>
      </div>

      {/* Gantt Chart */}
      {ganttChart.length > 0 && (
        <GlassCard className="p-4">
          <SectionHeader title="Gantt Chart" color="#00ff88" />
          <GanttChart gantt={ganttChart} />
        </GlassCard>
      )}

      {/* Metrics */}
      {metrics && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 md:grid-cols-5 gap-3"
        >
          <MetricWidget label="Avg Waiting" value={`${metrics.avgWaitingTime.toFixed(2)}`} color="#ffd60a" />
          <MetricWidget label="Avg Turnaround" value={`${metrics.avgTurnaroundTime.toFixed(2)}`} color="#00f5ff" />
          <MetricWidget label="Avg Response" value={`${metrics.avgResponseTime.toFixed(2)}`} color="#a855f7" />
          <MetricWidget label="CPU Util." value={`${metrics.cpuUtilization.toFixed(1)}%`} color="#00ff88" />
          <MetricWidget label="Throughput" value={`${metrics.throughput.toFixed(3)}`} color="#ff6b35" sublabel="proc/unit" />
        </motion.div>
      )}

      {/* Per-process breakdown */}
      {ganttChart.length > 0 && (
        <GlassCard className="p-4">
          <SectionHeader title="Process Breakdown" color="#ffd60a" />
          <ProcessBreakdownTable gantt={ganttChart} inputs={inputProcesses} />
        </GlassCard>
      )}
    </div>
  );
};

// ── Gantt Chart ────────────────────────────────────────────
const GanttChart: React.FC<{ gantt: GanttEntry[] }> = ({ gantt }) => {
  const [hovered, setHovered] = useState<GanttEntry | null>(null);
  if (gantt.length === 0) return null;

  const totalTime = gantt[gantt.length - 1].end;
  const barHeight = 40;
  const timelineH = 20;

  return (
    <div className="relative overflow-x-auto">
      <div className="relative" style={{ height: barHeight + timelineH + 20, minWidth: Math.max(600, totalTime * 30) }}>
        {/* Gantt bars */}
        {gantt.map((entry, i) => {
          const left = (entry.start / totalTime) * 100;
          const width = ((entry.end - entry.start) / totalTime) * 100;

          return (
            <motion.div
              key={`${entry.processId}-${entry.start}`}
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.4, delay: i * 0.06, ease: 'easeOut' }}
              style={{
                left: `${left}%`,
                width: `${width}%`,
                top: 0,
                height: barHeight,
                background: `linear-gradient(135deg, ${entry.color}40, ${entry.color}20)`,
                borderColor: `${entry.color}80`,
                transformOrigin: 'left',
              }}
              className="absolute border rounded-sm flex items-center justify-center px-1 cursor-pointer
                hover:brightness-110 transition-all duration-150 overflow-hidden"
              onMouseEnter={() => setHovered(entry)}
              onMouseLeave={() => setHovered(null)}
            >
              <span className="font-mono text-xs font-bold truncate" style={{ color: entry.color }}>
                {entry.name}
              </span>
            </motion.div>
          );
        })}

        {/* Timeline ticks */}
        <div className="absolute left-0 right-0" style={{ top: barHeight + 4 }}>
          {Array.from(new Set(gantt.flatMap(e => [e.start, e.end]))).sort((a, b) => a - b).map(t => (
            <div
              key={t}
              className="absolute flex flex-col items-center"
              style={{ left: `${(t / totalTime) * 100}%`, transform: 'translateX(-50%)' }}
            >
              <div className="w-px h-2 bg-slate-700" />
              <span className="font-mono text-xs text-slate-600">{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Hover tooltip */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-2 inline-flex items-center gap-3 px-3 py-2 rounded bg-panel border border-border/60 font-mono text-xs"
          >
            <ProcessColorDot color={hovered.color} />
            <span className="text-slate-300">{hovered.name}</span>
            <span className="text-slate-500">Start: <span className="text-cyan">{hovered.start}</span></span>
            <span className="text-slate-500">End: <span className="text-cyan">{hovered.end}</span></span>
            <span className="text-slate-500">Duration: <span className="text-green-neon">{hovered.end - hovered.start}</span></span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── Process Input Row ──────────────────────────────────────
const ProcessInputRow: React.FC<{
  process: ProcessInput;
  index: number;
  onChange: (field: keyof ProcessInput, val: string | number) => void;
  onRemove: () => void;
}> = ({ process: p, index, onChange, onRemove }) => (
  <tr className="border-b border-border/20 hover:bg-surface/30 transition-colors group">
    <td className="py-1.5 pr-2">
      <ProcessColorDot color={p.color} />
    </td>
    <td className="py-1.5 pr-2">
      <input
        type="text"
        value={p.name}
        onChange={e => onChange('name', e.target.value)}
        className="bg-transparent font-mono text-xs text-slate-300 w-16 focus:outline-none focus:text-white"
      />
    </td>
    <td className="py-1.5 pr-4 text-right">
      <input
        type="number"
        min={0}
        value={p.arrivalTime}
        onChange={e => onChange('arrivalTime', +e.target.value)}
        className="bg-transparent font-mono text-xs text-slate-300 w-12 text-right focus:outline-none focus:text-white"
      />
    </td>
    <td className="py-1.5 pr-4 text-right">
      <input
        type="number"
        min={1}
        value={p.burstTime}
        onChange={e => onChange('burstTime', +e.target.value)}
        className="bg-transparent font-mono text-xs text-slate-300 w-12 text-right focus:outline-none focus:text-white"
      />
    </td>
    <td className="py-1.5 pr-4 text-right">
      <input
        type="number"
        min={1}
        max={10}
        value={p.priority}
        onChange={e => onChange('priority', +e.target.value)}
        className="bg-transparent font-mono text-xs text-slate-300 w-12 text-right focus:outline-none focus:text-white"
      />
    </td>
    <td className="py-1.5 text-right">
      <button
        onClick={onRemove}
        className="text-slate-700 hover:text-red-neon transition-colors opacity-0 group-hover:opacity-100 font-mono text-xs"
      >
        ✕
      </button>
    </td>
  </tr>
);

// ── Process Breakdown Table ────────────────────────────────
const ProcessBreakdownTable: React.FC<{
  gantt: GanttEntry[];
  inputs: ProcessInput[];
}> = ({ gantt, inputs }) => {
  const rows = inputs.map(p => {
    const bars = gantt.filter(g => g.processId === p.id);
    if (!bars.length) return null;
    const finish = bars[bars.length - 1].end;
    const first = bars[0].start;
    const ta = finish - p.arrivalTime;
    const wt = Math.max(0, ta - p.burstTime);
    const resp = Math.max(0, first - p.arrivalTime);
    return { p, finish, first, ta, wt, resp };
  }).filter(Boolean);

  return (
    <div className="overflow-x-auto">
      <table className="w-full font-mono text-xs">
        <thead>
          <tr className="text-slate-500 border-b border-border/30">
            {['Process', 'Arrival', 'Burst', 'Start', 'Finish', 'WT', 'TAT', 'RT'].map(h => (
              <th key={h} className="text-right pb-2 pr-4 first:text-left">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => row && (
            <tr key={row.p.id} className="border-b border-border/10 hover:bg-surface/30">
              <td className="py-1.5 pr-4">
                <div className="flex items-center gap-1.5">
                  <ProcessColorDot color={row.p.color} size={6} />
                  <span className="text-slate-300">{row.p.name}</span>
                </div>
              </td>
              <td className="py-1.5 pr-4 text-right text-slate-500">{row.p.arrivalTime}</td>
              <td className="py-1.5 pr-4 text-right text-slate-500">{row.p.burstTime}</td>
              <td className="py-1.5 pr-4 text-right text-cyan">{row.first}</td>
              <td className="py-1.5 pr-4 text-right text-cyan">{row.finish}</td>
              <td className="py-1.5 pr-4 text-right text-yellow-neon">{row.wt}</td>
              <td className="py-1.5 pr-4 text-right text-green-neon">{row.ta}</td>
              <td className="py-1.5 pr-4 text-right text-violet-bright">{row.resp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
