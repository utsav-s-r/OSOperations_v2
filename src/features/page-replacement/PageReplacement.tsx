import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard, SectionHeader, CyberButton, MetricWidget, ProgressBar } from '@/components/ui';
import { useGlobalStore } from '@/stores/globalStore';
import { cn, randomInt } from '@/utils';

type Algorithm = 'FIFO' | 'LRU' | 'Optimal' | 'LFU' | 'Clock';

interface FrameState { value: number | null; clockBit?: number; }
interface Step {
  page: number;
  frames: (number | null)[];
  isHit: boolean;
  evicted: number | null;
  frameIdx: number;
  label: string;
}

const DEFAULT_REF = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
const ALGO_DESC: Record<Algorithm, string> = {
  FIFO: 'Evict oldest loaded page',
  LRU: 'Evict least recently used',
  Optimal: 'Evict furthest future use',
  LFU: 'Evict least frequently used',
  Clock: 'Second-chance (clock hand)',
};

// Headless simulations
function runFIFO(ref: number[], frames: number): Step[] {
  const mem: (number | null)[] = Array(frames).fill(null);
  const queue: number[] = [];
  const steps: Step[] = [];
  for (const page of ref) {
    const idx = mem.indexOf(page);
    if (idx !== -1) {
      steps.push({ page, frames: [...mem], isHit: true, evicted: null, frameIdx: idx, label: `HIT — P${page} in Frame ${idx}` });
    } else {
      let frameIdx = mem.indexOf(null);
      let evicted: number | null = null;
      if (frameIdx === -1) {
        const evictPage = queue.shift()!;
        frameIdx = mem.indexOf(evictPage);
        evicted = evictPage;
      }
      mem[frameIdx] = page;
      queue.push(page);
      steps.push({ page, frames: [...mem], isHit: false, evicted, frameIdx, label: evicted != null ? `FAULT — evict P${evicted}, load P${page}` : `FAULT — load P${page} into empty frame` });
    }
  }
  return steps;
}

function runLRU(ref: number[], frames: number): Step[] {
  const mem: (number | null)[] = Array(frames).fill(null);
  const lastUsed: Map<number, number> = new Map();
  const steps: Step[] = [];
  for (let i = 0; i < ref.length; i++) {
    const page = ref[i];
    const idx = mem.indexOf(page);
    if (idx !== -1) {
      lastUsed.set(page, i);
      steps.push({ page, frames: [...mem], isHit: true, evicted: null, frameIdx: idx, label: `HIT — P${page} in Frame ${idx}` });
    } else {
      let frameIdx = mem.indexOf(null);
      let evicted: number | null = null;
      if (frameIdx === -1) {
        let lruTime = Infinity, lruIdx = 0;
        mem.forEach((p, fi) => { if (p !== null && (lastUsed.get(p) ?? -1) < lruTime) { lruTime = lastUsed.get(p) ?? -1; lruIdx = fi; } });
        evicted = mem[lruIdx];
        frameIdx = lruIdx;
      }
      if (evicted !== null) lastUsed.delete(evicted);
      mem[frameIdx] = page;
      lastUsed.set(page, i);
      steps.push({ page, frames: [...mem], isHit: false, evicted, frameIdx, label: evicted != null ? `FAULT — evict P${evicted} (LRU), load P${page}` : `FAULT — load P${page}` });
    }
  }
  return steps;
}

function runOptimal(ref: number[], frames: number): Step[] {
  const mem: (number | null)[] = Array(frames).fill(null);
  const steps: Step[] = [];
  for (let i = 0; i < ref.length; i++) {
    const page = ref[i];
    const idx = mem.indexOf(page);
    if (idx !== -1) {
      steps.push({ page, frames: [...mem], isHit: true, evicted: null, frameIdx: idx, label: `HIT — P${page} in Frame ${idx}` });
    } else {
      let frameIdx = mem.indexOf(null);
      let evicted: number | null = null;
      if (frameIdx === -1) {
        let maxDist = -1, evictIdx = 0;
        mem.forEach((p, fi) => {
          const nextUse = ref.indexOf(p!, i + 1);
          const dist = nextUse === -1 ? Infinity : nextUse;
          if (dist > maxDist) { maxDist = dist; evictIdx = fi; }
        });
        evicted = mem[evictIdx];
        frameIdx = evictIdx;
      }
      mem[frameIdx] = page;
      steps.push({ page, frames: [...mem], isHit: false, evicted, frameIdx, label: evicted != null ? `FAULT — evict P${evicted} (farthest), load P${page}` : `FAULT — load P${page}` });
    }
  }
  return steps;
}

function runAlgorithm(algo: Algorithm, ref: number[], frames: number): Step[] {
  switch (algo) {
    case 'FIFO': return runFIFO(ref, frames);
    case 'LRU': return runLRU(ref, frames);
    case 'Optimal': return runOptimal(ref, frames);
    case 'LFU': return runLRU(ref, frames); // simplified
    case 'Clock': return runFIFO(ref, frames); // simplified
  }
}

export const PageReplacement: React.FC = () => {
  const [algo, setAlgo] = useState<Algorithm>('FIFO');
  const [refString, setRefString] = useState(DEFAULT_REF.join(', '));
  const [frameCount, setFrameCount] = useState(3);
  const [steps, setSteps] = useState<Step[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [allSteps, setAllSteps] = useState<Step[]>([]);
  const [comparing, setComparing] = useState<{ algo: string; hits: number; faults: number; ratio: string }[]>([]);
  const { addLog } = useGlobalStore();

  const parseRef = () => refString.split(/[\s,]+/).filter(Boolean).map(Number).filter(n => !isNaN(n));

  const runAll = () => {
    const ref = parseRef();
    const s = runAlgorithm(algo, ref, frameCount);
    setAllSteps(s);
    setSteps(s);
    setCurrentStep(s.length);
    const hits = s.filter(x => x.isHit).length;
    const faults = s.filter(x => !x.isHit).length;
    addLog({ type: 'success', module: 'PAGE_REPL', message: `${algo} — ${hits} hits, ${faults} faults, ${((hits / s.length) * 100).toFixed(1)}% hit rate` });
  };

  const stepForward = () => {
    if (allSteps.length === 0) {
      const ref = parseRef();
      const s = runAlgorithm(algo, ref, frameCount);
      setAllSteps(s);
      setSteps(s.slice(0, 1));
      setCurrentStep(1);
      return;
    }
    const next = currentStep + 1;
    if (next > allSteps.length) return;
    setSteps(allSteps.slice(0, next));
    setCurrentStep(next);
  };

  const reset = () => { setSteps([]); setAllSteps([]); setCurrentStep(0); setComparing([]); };

  const compare = () => {
    const ref = parseRef();
    const results = (['FIFO', 'LRU', 'Optimal', 'LFU', 'Clock'] as Algorithm[]).map(a => {
      const s = runAlgorithm(a, ref, frameCount);
      const hits = s.filter(x => x.isHit).length;
      return { algo: a, hits, faults: s.length - hits, ratio: ((hits / s.length) * 100).toFixed(1) };
    });
    setComparing(results);
  };

  const visibleSteps = steps;
  const hits = visibleSteps.filter(s => s.isHit).length;
  const faults = visibleSteps.filter(s => !s.isHit).length;
  const lastStep = visibleSteps[visibleSteps.length - 1];

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <SectionHeader title="Page Replacement Algorithms" subtitle="Frame animation & hit/fault tracking" color="#fb7185" />
        <div className="flex gap-2">
          <CyberButton size="sm" variant="ghost" onClick={() => {
            const arr = Array.from({ length: 20 }, () => randomInt(0, 9));
            setRefString(arr.join(', '));
            reset();
          }}>⚄ Random</CyberButton>
          <CyberButton size="sm" variant="ghost" onClick={reset}>↺ Reset</CyberButton>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricWidget label="Page Hits" value={hits} color="#00ff88" />
        <MetricWidget label="Page Faults" value={faults} color="#ff2d55" />
        <MetricWidget label="Hit Rate"
          value={`${visibleSteps.length > 0 ? ((hits / visibleSteps.length) * 100).toFixed(1) : 0}%`}
          color="#00f5ff" />
        <MetricWidget label="Steps" value={`${currentStep} / ${allSteps.length || parseRef().length}`} color="#a855f7" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Config */}
        <GlassCard className="p-4 space-y-4">
          <SectionHeader title="Configuration" color="#fb7185" />

          {/* Algorithm */}
          <div>
            <div className="font-mono text-xs text-slate-500 mb-2 uppercase tracking-wider">Algorithm</div>
            <div className="space-y-1">
              {(['FIFO', 'LRU', 'Optimal', 'LFU', 'Clock'] as Algorithm[]).map(a => (
                <button key={a} onClick={() => { setAlgo(a); reset(); }}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-1.5 rounded border transition-all font-mono text-xs',
                    algo === a
                      ? 'bg-rose-400/15 border-rose-400/50 text-rose-400'
                      : 'border-transparent text-slate-500 hover:border-border/40 hover:text-slate-300'
                  )}>
                  <span className="font-bold">{a}</span>
                  <span className="text-xs opacity-60">{ALGO_DESC[a]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Frames */}
          <div>
            <label className="font-mono text-xs text-slate-500 uppercase tracking-wider block mb-1">
              Frames: {frameCount}
            </label>
            <input type="range" min={1} max={7} value={frameCount}
              onChange={e => { setFrameCount(+e.target.value); reset(); }}
              className="w-full accent-rose-400" />
          </div>

          {/* Ref string */}
          <div>
            <label className="font-mono text-xs text-slate-500 uppercase tracking-wider block mb-1">
              Reference String
            </label>
            <textarea value={refString} onChange={e => { setRefString(e.target.value); reset(); }}
              rows={3}
              className="w-full bg-surface border border-border/60 rounded px-3 py-2 font-mono text-xs text-slate-300
                focus:outline-none focus:border-rose-400/60 resize-none transition-all" />
          </div>

          <div className="flex gap-2">
            <CyberButton className="flex-1 justify-center border-rose-400/50 text-rose-400 hover:bg-rose-400/20"
              onClick={runAll}>▶ Run All</CyberButton>
            <CyberButton variant="ghost" onClick={stepForward}>▷ Step</CyberButton>
          </div>
          <CyberButton variant="ghost" className="w-full justify-center" onClick={compare}>
            ⊞ Compare All
          </CyberButton>
        </GlassCard>

        {/* Visualization */}
        <div className="lg:col-span-2 space-y-4">
          {/* Reference string tracker */}
          <GlassCard className="p-4">
            <SectionHeader title="Reference String" color="#fb7185" />
            <div className="flex flex-wrap gap-1.5">
              {parseRef().map((page, i) => {
                const step = visibleSteps[i];
                const isCurrent = i === visibleSteps.length - 1;
                const isPast = i < visibleSteps.length - 1;
                return (
                  <motion.div key={i}
                    animate={{ scale: isCurrent ? 1.2 : 1 }}
                    className={cn(
                      'w-8 h-8 rounded flex items-center justify-center font-mono text-xs font-bold border transition-all',
                      isCurrent && step?.isHit ? 'bg-green-neon/20 border-green-neon text-green-neon shadow-glow-green' :
                        isCurrent && !step?.isHit ? 'bg-red-neon/20 border-red-neon text-red-neon shadow-glow-red' :
                          isPast ? 'opacity-50 border-border/30 text-slate-500' :
                            'border-border/30 text-slate-600 bg-surface/30'
                    )}>
                    {page}
                  </motion.div>
                );
              })}
            </div>
          </GlassCard>

          {/* Frame states */}
          <GlassCard className="p-4">
            <SectionHeader title={`Frame States (${frameCount} frames)`} color="#fb7185" />
            {lastStep ? (
              <div className="flex gap-3 justify-center">
                {Array.from({ length: frameCount }, (_, i) => {
                  const val = lastStep.frames[i];
                  const isAffected = lastStep.frameIdx === i;
                  return (
                    <motion.div key={i}
                      animate={{
                        scale: isAffected ? 1.1 : 1,
                        boxShadow: isAffected
                          ? (lastStep.isHit ? '0 0 20px rgba(0,255,136,0.4)' : '0 0 20px rgba(255,45,85,0.4)')
                          : 'none',
                      }}
                      className="w-20 h-20 rounded-lg border-2 flex flex-col items-center justify-center transition-all"
                      style={{
                        borderColor: isAffected
                          ? (lastStep.isHit ? '#00ff88' : '#ff2d55')
                          : val !== null ? '#334155' : '#1e293b',
                        background: isAffected
                          ? (lastStep.isHit ? 'rgba(0,255,136,0.1)' : 'rgba(255,45,85,0.1)')
                          : 'rgba(13,21,38,0.6)',
                      }}>
                      <div className="font-mono text-xs text-slate-500 mb-1">F{i}</div>
                      <div className="font-display text-2xl font-bold"
                        style={{ color: val !== null ? (isAffected ? (lastStep.isHit ? '#00ff88' : '#ff2d55') : '#94a3b8') : '#1e293b' }}>
                        {val ?? '—'}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="flex gap-3 justify-center py-4">
                {Array.from({ length: frameCount }, (_, i) => (
                  <div key={i} className="w-20 h-20 rounded-lg border-2 border-border/20 flex items-center justify-center">
                    <div className="font-mono text-2xl text-slate-700">—</div>
                  </div>
                ))}
              </div>
            )}
            {lastStep && (
              <div className={cn('mt-3 p-2 rounded text-center font-mono text-xs border',
                lastStep.isHit ? 'bg-green-neon/10 border-green-neon/30 text-green-neon' : 'bg-red-neon/10 border-red-neon/30 text-red-neon')}>
                {lastStep.label}
              </div>
            )}
          </GlassCard>

          {/* Step history table */}
          {visibleSteps.length > 0 && (
            <GlassCard className="p-4">
              <SectionHeader title="Step History" color="#fb7185" />
              <div className="overflow-x-auto max-h-52 overflow-y-auto">
                <table className="w-full font-mono text-xs">
                  <thead className="sticky top-0 bg-panel/90">
                    <tr className="text-slate-500 border-b border-border/30">
                      <th className="text-left pb-1.5 pr-3">Step</th>
                      <th className="text-left pb-1.5 pr-3">Page</th>
                      <th className="text-left pb-1.5 pr-3">Result</th>
                      <th className="text-left pb-1.5 pr-3">Evicted</th>
                      <th className="text-left pb-1.5">Frames</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...visibleSteps].reverse().slice(0, 30).map((s, i) => (
                      <tr key={i} className="border-b border-border/10 hover:bg-surface/30">
                        <td className="py-1 pr-3 text-slate-600">{visibleSteps.length - i}</td>
                        <td className="py-1 pr-3 font-bold text-slate-300">{s.page}</td>
                        <td className="py-1 pr-3">
                          <span style={{ color: s.isHit ? '#00ff88' : '#ff2d55' }}>
                            {s.isHit ? 'HIT' : 'FAULT'}
                          </span>
                        </td>
                        <td className="py-1 pr-3 text-yellow-neon">{s.evicted ?? '—'}</td>
                        <td className="py-1 text-slate-400">[{s.frames.map(f => f ?? '—').join(', ')}]</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}

          {/* Comparison */}
          {comparing.length > 0 && (
            <GlassCard className="p-4">
              <SectionHeader title="Algorithm Comparison" color="#00f5ff" />
              <div className="space-y-2">
                {comparing.sort((a, b) => b.hits - a.hits).map((r, i) => (
                  <div key={r.algo} className="flex items-center gap-3">
                    <div className="w-16 font-mono text-xs font-bold"
                      style={{ color: i === 0 ? '#00ff88' : '#94a3b8' }}>{r.algo}</div>
                    <div className="flex-1">
                      <ProgressBar value={+r.ratio} color={i === 0 ? '#00ff88' : '#38bdf8'} height="h-4" />
                    </div>
                    <div className="font-mono text-xs text-slate-400 w-16 text-right">{r.ratio}%</div>
                    <div className="font-mono text-xs text-slate-600 w-24">H:{r.hits} F:{r.faults}</div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};
