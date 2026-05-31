import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard, SectionHeader, CyberButton, MetricWidget } from '@/components/ui';
import { useGlobalStore } from '@/stores/globalStore';
import { cn } from '@/utils';

type DeadlockTab = 'bankers' | 'rag';

// ── Banker's Algorithm ─────────────────────────────────────
interface BankersState {
  processes: string[];
  resources: string[];
  allocation: number[][];
  max: number[][];
  available: number[];
}

const DEFAULT_STATE: BankersState = {
  processes: ['P0', 'P1', 'P2', 'P3', 'P4'],
  resources: ['A', 'B', 'C'],
  allocation: [
    [0, 1, 0],
    [2, 0, 0],
    [3, 0, 2],
    [2, 1, 1],
    [0, 0, 2],
  ],
  max: [
    [7, 5, 3],
    [3, 2, 2],
    [9, 0, 2],
    [2, 2, 2],
    [4, 3, 3],
  ],
  available: [3, 3, 2],
};

function computeNeed(state: BankersState) {
  return state.max.map((row, i) => row.map((v, j) => v - state.allocation[i][j]));
}

function bankersAlgorithm(state: BankersState): { safe: boolean; sequence: string[]; steps: string[] } {
  const n = state.processes.length;
  const m = state.resources.length;
  const need = computeNeed(state);
  const work = [...state.available];
  const finish = Array(n).fill(false);
  const sequence: string[] = [];
  const steps: string[] = [];

  steps.push(`Initial Available: [${work.join(', ')}]`);

  let found = true;
  while (found) {
    found = false;
    for (let i = 0; i < n; i++) {
      if (!finish[i] && need[i].every((v, j) => v <= work[j])) {
        steps.push(`${state.processes[i]}: Need [${need[i].join(',')}] ≤ Work [${work.join(',')}] → ALLOCATE`);
        for (let j = 0; j < m; j++) work[j] += state.allocation[i][j];
        finish[i] = true;
        sequence.push(state.processes[i]);
        found = true;
        steps.push(`  Work updated to [${work.join(', ')}]`);
      }
    }
  }

  const safe = finish.every(Boolean);
  return { safe, sequence, steps };
}

export const Deadlock: React.FC = () => {
  const [tab, setTab] = useState<DeadlockTab>('bankers');
  const [state, setState] = useState<BankersState>(DEFAULT_STATE);
  const [result, setResult] = useState<ReturnType<typeof bankersAlgorithm> | null>(null);
  const [highlightSeq, setHighlightSeq] = useState<string[]>([]);
  const { addLog } = useGlobalStore();

  const need = computeNeed(state);

  const runBankers = () => {
    const res = bankersAlgorithm(state);
    setResult(res);
    setHighlightSeq([]);
    // Animate sequence reveal
    res.sequence.forEach((p, i) => {
      setTimeout(() => setHighlightSeq(prev => [...prev, p]), i * 400);
    });
    addLog({
      type: res.safe ? 'success' : 'error',
      module: 'DEADLOCK',
      message: res.safe
        ? `Safe state found! Sequence: ${res.sequence.join(' → ')}`
        : 'DEADLOCK DETECTED — no safe sequence exists',
    });
  };

  const updateCell = (matrix: 'allocation' | 'max', row: number, col: number, val: number) => {
    setState(s => ({
      ...s,
      [matrix]: s[matrix].map((r, i) => i === row ? r.map((v, j) => j === col ? val : v) : r),
    }));
    setResult(null);
  };

  const updateAvailable = (col: number, val: number) => {
    setState(s => ({ ...s, available: s.available.map((v, j) => j === col ? val : v) }));
    setResult(null);
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <SectionHeader title="Deadlock Detection" subtitle="Banker's Algorithm & Resource Allocation Graph" color="#ff2d55" />
        <div className="flex gap-1 bg-surface/40 p-1 rounded border border-border/40">
          {(['bankers', 'rag'] as DeadlockTab[]).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={cn('px-3 py-1 rounded font-mono text-xs uppercase tracking-wider transition-all',
                tab === t ? 'bg-panel text-red-neon border border-red-neon/40' : 'text-slate-500 hover:text-slate-300')}>
              {t === 'bankers' ? "Banker's Algo" : 'RAG'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'bankers' && (
        <div className="space-y-5">
          {/* Available resources */}
          <GlassCard className="p-4">
            <SectionHeader title="Available Resources" color="#00f5ff" />
            <div className="flex gap-4">
              {state.resources.map((r, j) => (
                <div key={j} className="flex flex-col items-center gap-1">
                  <span className="font-mono text-xs text-slate-500">{r}</span>
                  <input type="number" min={0} value={state.available[j]}
                    onChange={e => updateAvailable(j, +e.target.value)}
                    className="w-14 text-center bg-surface border border-border/60 rounded px-2 py-1.5 font-mono text-sm text-cyan focus:outline-none focus:border-cyan/60" />
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Matrices */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <MatrixTable title="Allocation" color="#a855f7" state={state} matrix={state.allocation}
              onUpdate={(r, c, v) => updateCell('allocation', r, c, v)} />
            <MatrixTable title="Maximum" color="#00f5ff" state={state} matrix={state.max}
              onUpdate={(r, c, v) => updateCell('max', r, c, v)} />
            <MatrixTable title="Need (Max - Alloc)" color="#ffd60a" state={state} matrix={need} readOnly />
          </div>

          {/* Run button */}
          <div className="flex gap-3">
            <CyberButton variant="red" glow onClick={runBankers}>▶ Run Banker's Algorithm</CyberButton>
            <CyberButton variant="ghost" onClick={() => { setState(DEFAULT_STATE); setResult(null); setHighlightSeq([]); }}>
              ↺ Reset
            </CyberButton>
          </div>

          {/* Result */}
          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="space-y-4">
                {/* Status banner */}
                <div className={cn('p-4 rounded-lg border text-center', result.safe
                  ? 'bg-green-neon/10 border-green-neon/40' : 'bg-red-neon/10 border-red-neon/40')}>
                  <div className="font-display text-lg font-bold mb-1"
                    style={{ color: result.safe ? '#00ff88' : '#ff2d55' }}>
                    {result.safe ? '✓ SAFE STATE' : '✕ DEADLOCK DETECTED'}
                  </div>
                  {result.safe && (
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      {result.sequence.map((p, i) => (
                        <React.Fragment key={p}>
                          <motion.span
                            initial={{ scale: 0 }} animate={{ scale: highlightSeq.includes(p) ? 1 : 0 }}
                            className="px-3 py-1 rounded font-mono text-sm font-bold bg-green-neon/20 text-green-neon border border-green-neon/40">
                            {p}
                          </motion.span>
                          {i < result.sequence.length - 1 && (
                            <motion.span animate={{ opacity: highlightSeq.includes(p) ? 1 : 0 }}
                              className="text-slate-500 font-mono">→</motion.span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>

                {/* Steps */}
                <GlassCard className="p-4">
                  <SectionHeader title="Execution Steps" color="#ffd60a" />
                  <div className="space-y-0.5 max-h-48 overflow-y-auto">
                    {result.steps.map((s, i) => (
                      <div key={i} className={cn('font-mono text-xs py-0.5 border-b border-border/10',
                        s.includes('ALLOCATE') ? 'text-green-neon' :
                          s.includes('Work') ? 'text-cyan/60' : 'text-slate-400')}>
                        {s}
                      </div>
                    ))}
                  </div>
                </GlassCard>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {tab === 'rag' && <RAGVisualizer state={state} />}
    </div>
  );
};

// ── Matrix Table ───────────────────────────────────────────
const MatrixTable: React.FC<{
  title: string; color: string; state: BankersState;
  matrix: number[][]; readOnly?: boolean;
  onUpdate?: (row: number, col: number, val: number) => void;
}> = ({ title, color, state, matrix, readOnly = false, onUpdate }) => (
  <GlassCard className="p-4">
    <SectionHeader title={title} color={color} />
    <table className="w-full font-mono text-xs">
      <thead>
        <tr className="text-slate-500 border-b border-border/30">
          <th className="text-left pb-1.5 pr-2">Proc</th>
          {state.resources.map(r => <th key={r} className="text-right pb-1.5 pr-2">{r}</th>)}
        </tr>
      </thead>
      <tbody>
        {matrix.map((row, i) => (
          <tr key={i} className="border-b border-border/10 hover:bg-surface/30">
            <td className="py-1.5 pr-2 font-bold" style={{ color }}>{state.processes[i]}</td>
            {row.map((val, j) => (
              <td key={j} className="py-1.5 pr-2 text-right">
                {readOnly ? (
                  <span style={{ color: val > 0 ? color : '#475569' }}>{val}</span>
                ) : (
                  <input type="number" min={0} value={val}
                    onChange={e => onUpdate?.(i, j, +e.target.value)}
                    className="w-10 text-right bg-transparent focus:outline-none focus:text-white transition-colors"
                    style={{ color: val > 0 ? color : '#475569' }} />
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </GlassCard>
);

// ── Resource Allocation Graph ──────────────────────────────
const RAGVisualizer: React.FC<{ state: BankersState }> = ({ state }) => {
  const W = 560, H = 340;
  const procY = 100, resY = 240;
  const procSpacing = W / (state.processes.length + 1);
  const resSpacing = W / (state.resources.length + 1);

  const procPos = (i: number) => ({ x: procSpacing * (i + 1), y: procY });
  const resPos = (j: number) => ({ x: resSpacing * (j + 1), y: resY });

  const need = computeNeed(state);

  return (
    <GlassCard className="p-4">
      <SectionHeader title="Resource Allocation Graph" color="#ff2d55" />
      <p className="font-mono text-xs text-slate-500 mb-3">
        Blue = allocation (resource → process) · Red = request (process → resource)
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxHeight: 340 }}>
        <defs>
          <marker id="arrow-alloc" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#00f5ff" />
          </marker>
          <marker id="arrow-req" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#ff2d55" />
          </marker>
        </defs>

        {/* Labels */}
        <text x={20} y={procY - 25} fill="#a855f7" fontSize="10" fontFamily="monospace">PROCESSES</text>
        <text x={20} y={resY - 25} fill="#ffd60a" fontSize="10" fontFamily="monospace">RESOURCES</text>

        {/* Allocation edges: resource → process */}
        {state.allocation.map((row, i) =>
          row.map((val, j) => val > 0 ? (
            <line key={`alloc-${i}-${j}`}
              x1={resPos(j).x} y1={resPos(j).y - 14}
              x2={procPos(i).x} y2={procPos(i).y + 14}
              stroke="#00f5ff" strokeWidth="1.5" strokeOpacity="0.6"
              markerEnd="url(#arrow-alloc)" />
          ) : null)
        )}

        {/* Request edges: process → resource */}
        {need.map((row, i) =>
          row.map((val, j) => val > 0 ? (
            <line key={`need-${i}-${j}`}
              x1={procPos(i).x} y1={procPos(i).y + 14}
              x2={resPos(j).x} y2={resPos(j).y - 14}
              stroke="#ff2d55" strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray="5,3"
              markerEnd="url(#arrow-req)" />
          ) : null)
        )}

        {/* Process nodes */}
        {state.processes.map((p, i) => {
          const pos = procPos(i);
          return (
            <g key={p}>
              <circle cx={pos.x} cy={pos.y} r={14} fill="rgba(168,85,247,0.15)" stroke="#a855f7" strokeWidth="1.5" />
              <text x={pos.x} y={pos.y + 4} textAnchor="middle" fill="#a855f7" fontSize="10" fontFamily="monospace" fontWeight="bold">{p}</text>
            </g>
          );
        })}

        {/* Resource nodes */}
        {state.resources.map((r, j) => {
          const pos = resPos(j);
          return (
            <g key={r}>
              <rect x={pos.x - 14} y={pos.y - 14} width={28} height={28}
                fill="rgba(255,214,10,0.1)" stroke="#ffd60a" strokeWidth="1.5" rx="3" />
              <text x={pos.x} y={pos.y + 4} textAnchor="middle" fill="#ffd60a" fontSize="10" fontFamily="monospace" fontWeight="bold">{r}</text>
              {/* Instances */}
              {Array.from({ length: state.available[j] + state.allocation.reduce((s, row) => s + row[j], 0) }, (_, k) => (
                <circle key={k} cx={pos.x - 8 + k * 8} cy={pos.y + 20} r={3}
                  fill="rgba(255,214,10,0.4)" stroke="#ffd60a" strokeWidth="0.5" />
              ))}
            </g>
          );
        })}
      </svg>
    </GlassCard>
  );
};
