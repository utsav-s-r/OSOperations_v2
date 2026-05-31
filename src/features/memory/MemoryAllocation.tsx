import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard, SectionHeader, CyberButton, MetricWidget, ProgressBar } from '@/components/ui';
import { useGlobalStore } from '@/stores/globalStore';
import { cn, randomInt, generateId } from '@/utils';

type Strategy = 'FirstFit' | 'BestFit' | 'WorstFit' | 'NextFit';
const TOTAL = 1024;
const OS_SIZE = 64;
const PROCESS_COLORS = ['#00f5ff','#a855f7','#00ff88','#ff6b35','#ffd60a','#ff2d55','#38bdf8','#fb7185'];

interface MemBlock {
  id: string;
  start: number;
  size: number;
  status: 'os' | 'allocated' | 'free';
  name?: string;
  color?: string;
}

function initBlocks(): MemBlock[] {
  return [
    { id: 'os', start: 0, size: OS_SIZE, status: 'os', name: 'OS Kernel' },
    { id: 'free-0', start: OS_SIZE, size: TOTAL - OS_SIZE, status: 'free' },
  ];
}

function allocate(blocks: MemBlock[], size: number, strategy: Strategy, name: string, color: string, nextFitStart = 0): { blocks: MemBlock[]; success: boolean; nextStart: number } {
  const freeBlocks = blocks
    .map((b, i) => ({ ...b, idx: i }))
    .filter(b => b.status === 'free' && b.size >= size);

  if (freeBlocks.length === 0) return { blocks, success: false, nextStart: nextFitStart };

  let chosen: typeof freeBlocks[0];
  if (strategy === 'FirstFit') {
    chosen = freeBlocks[0];
  } else if (strategy === 'BestFit') {
    chosen = freeBlocks.reduce((best, b) => b.size < best.size ? b : best);
  } else if (strategy === 'WorstFit') {
    chosen = freeBlocks.reduce((worst, b) => b.size > worst.size ? b : worst);
  } else { // NextFit
    const after = freeBlocks.filter(b => b.start >= nextFitStart);
    chosen = after.length > 0 ? after[0] : freeBlocks[0];
  }

  const newBlocks = [...blocks];
  const alloc: MemBlock = {
    id: generateId('alloc'),
    start: chosen.start,
    size,
    status: 'allocated',
    name,
    color,
  };

  if (chosen.size > size) {
    const remaining: MemBlock = {
      id: generateId('free'),
      start: chosen.start + size,
      size: chosen.size - size,
      status: 'free',
    };
    newBlocks.splice(chosen.idx, 1, alloc, remaining);
  } else {
    newBlocks.splice(chosen.idx, 1, alloc);
  }

  return { blocks: newBlocks, success: true, nextStart: chosen.start + size };
}

function compact(blocks: MemBlock[]): MemBlock[] {
  const allocated = blocks.filter(b => b.status !== 'free');
  let pos = 0;
  const compacted = allocated.map(b => {
    const nb = { ...b, start: pos };
    pos += b.size;
    return nb;
  });
  const freeSize = TOTAL - pos;
  if (freeSize > 0) {
    compacted.push({ id: generateId('free'), start: pos, size: freeSize, status: 'free' });
  }
  return compacted;
}

export const MemoryAllocation: React.FC = () => {
  const [blocks, setBlocks] = useState<MemBlock[]>(initBlocks());
  const [strategy, setStrategy] = useState<Strategy>('FirstFit');
  const [procName, setProcName] = useState('');
  const [procSize, setProcSize] = useState(64);
  const [nextFitPos, setNextFitPos] = useState(0);
  const [colorIdx, setColorIdx] = useState(0);
  const [compacting, setCompacting] = useState(false);
  const { addLog } = useGlobalStore();

  const allocated = blocks.filter(b => b.status === 'allocated').reduce((s, b) => s + b.size, 0);
  const free = blocks.filter(b => b.status === 'free').reduce((s, b) => s + b.size, 0);
  const freeBlocks = blocks.filter(b => b.status === 'free').length;
  const fragmentation = freeBlocks > 1
    ? ((1 - Math.max(...blocks.filter(b => b.status === 'free').map(b => b.size)) / free) * 100)
    : 0;

  const handleAllocate = () => {
    const name = procName.trim() || `P${colorIdx + 1}`;
    const color = PROCESS_COLORS[colorIdx % PROCESS_COLORS.length];
    const { blocks: nb, success, nextStart } = allocate(blocks, procSize, strategy, name, color, nextFitPos);
    if (success) {
      setBlocks(nb);
      setColorIdx(i => i + 1);
      setNextFitPos(nextStart);
      setProcName('');
      addLog({ type: 'success', module: 'MEMORY', message: `Allocated ${procSize}MB for "${name}" using ${strategy}` });
    } else {
      addLog({ type: 'error', module: 'MEMORY', message: `Allocation failed — insufficient contiguous space for ${procSize}MB` });
    }
  };

  const handleFree = (id: string) => {
    setBlocks(prev => {
      const updated = prev.map(b => b.id === id
        ? { ...b, status: 'free' as const, name: undefined, color: undefined }
        : b
      );
      // Merge adjacent free blocks
      const merged: MemBlock[] = [];
      for (const b of updated) {
        const last = merged[merged.length - 1];
        if (last && last.status === 'free' && b.status === 'free') {
          last.size += b.size;
        } else {
          merged.push({ ...b });
        }
      }
      return merged;
    });
    addLog({ type: 'info', module: 'MEMORY', message: `Freed memory block (merged adjacent free blocks)` });
  };

  const handleCompact = async () => {
    setCompacting(true);
    await new Promise(r => setTimeout(r, 600));
    setBlocks(compact(blocks));
    setCompacting(false);
    addLog({ type: 'success', module: 'MEMORY', message: 'Memory compaction complete — all free space consolidated' });
  };

  const handleRandom = () => {
    let b = initBlocks();
    let ci = 0;
    const procs = [
      { name: 'kernel', size: 80 },
      { name: 'chrome', size: 200 },
      { name: 'gcc', size: 120 },
      { name: 'vim', size: 40 },
    ];
    for (const p of procs) {
      const res = allocate(b, p.size, 'FirstFit', p.name, PROCESS_COLORS[ci++ % PROCESS_COLORS.length], 0);
      if (res.success) b = res.blocks;
    }
    setBlocks(b);
    setColorIdx(procs.length);
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <SectionHeader title="Memory Allocation Simulator" subtitle="1024 MB total RAM" color="#ff6b35" />
        <div className="flex gap-2">
          <CyberButton size="sm" variant="ghost" onClick={handleRandom}>⚄ Load Sample</CyberButton>
          <CyberButton size="sm" variant="ghost" onClick={() => { setBlocks(initBlocks()); setColorIdx(0); }}>↺ Reset</CyberButton>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricWidget label="Allocated" value={`${allocated} MB`} color="#ff6b35" />
        <MetricWidget label="Free" value={`${free} MB`} color="#00ff88" />
        <MetricWidget label="Free Blocks" value={freeBlocks} color="#00f5ff" />
        <MetricWidget label="Fragmentation" value={`${fragmentation.toFixed(1)}%`} color="#ffd60a" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Controls */}
        <GlassCard className="p-4 space-y-4">
          <SectionHeader title="Allocation" color="#ff6b35" />

          {/* Strategy */}
          <div className="space-y-2">
            <div className="font-mono text-xs text-slate-500 uppercase tracking-wider">Strategy</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['FirstFit', 'BestFit', 'WorstFit', 'NextFit'] as Strategy[]).map(s => (
                <button key={s} onClick={() => setStrategy(s)}
                  className={cn(
                    'py-1.5 rounded font-mono text-xs font-bold uppercase transition-all',
                    strategy === s
                      ? 'bg-orange-neon/20 text-orange-neon border border-orange-neon/50'
                      : 'bg-surface/40 text-slate-500 border border-border/40 hover:text-slate-300'
                  )}>
                  {s.replace('Fit', ' Fit').replace('Next', 'Next ')}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="space-y-2">
            <label className="font-mono text-xs text-slate-500 block">Process Name</label>
            <input type="text" value={procName} placeholder="e.g. chrome"
              onChange={e => setProcName(e.target.value)}
              className="w-full bg-surface border border-border/60 rounded px-3 py-1.5 font-mono text-sm text-slate-200
                focus:outline-none focus:border-orange-neon/60 transition-all" />
          </div>
          <div className="space-y-2">
            <label className="font-mono text-xs text-slate-500 block">Size (MB): {procSize}</label>
            <input type="range" min={16} max={300} step={8} value={procSize}
              onChange={e => setProcSize(+e.target.value)}
              className="w-full accent-orange-neon" />
          </div>

          <CyberButton variant="ghost" glow className="w-full justify-center border-orange-neon/50 text-orange-neon hover:bg-orange-neon/20"
            onClick={handleAllocate}>
            + Allocate {procSize} MB
          </CyberButton>

          <CyberButton variant="ghost" className="w-full justify-center" onClick={handleCompact} disabled={compacting}>
            {compacting ? '⟳ Compacting…' : '⊡ Compact Memory'}
          </CyberButton>
        </GlassCard>

        {/* Memory map */}
        <div className="lg:col-span-2">
          <GlassCard className="p-4">
            <SectionHeader title="Memory Map — 1024 MB" color="#ff6b35" />

            {/* Bar visualization */}
            <div className="relative h-16 rounded-lg overflow-hidden border border-border/40 mb-4 flex">
              {blocks.map(b => (
                <motion.div
                  key={b.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    width: `${(b.size / TOTAL) * 100}%`,
                    background: b.status === 'os' ? 'rgba(100,116,139,0.4)'
                      : b.status === 'allocated' ? `${b.color}30`
                        : 'rgba(30,41,59,0.4)',
                    borderRight: `2px solid ${b.color || '#1e293b'}40`,
                  }}
                  className="flex items-center justify-center overflow-hidden transition-all duration-400"
                >
                  {b.size > 40 && (
                    <span className="font-mono text-xs font-bold truncate px-1"
                      style={{ color: b.status === 'os' ? '#94a3b8' : b.color || '#475569', fontSize: b.size < 60 ? '9px' : '11px' }}>
                      {b.status === 'free' ? 'FREE' : b.name}
                    </span>
                  )}
                </motion.div>
              ))}
            </div>

            {/* Block list */}
            <div className="space-y-1 max-h-72 overflow-y-auto">
              {blocks.map(b => (
                <motion.div
                  key={b.id}
                  layout
                  className="flex items-center gap-3 py-2 px-3 rounded border border-transparent hover:border-border/40 hover:bg-surface/40 transition-all group"
                >
                  <div className="w-3 h-3 rounded-sm flex-shrink-0"
                    style={{
                      background: b.status === 'os' ? '#475569' : b.status === 'allocated' ? b.color : '#1e293b',
                      border: `1px solid ${b.status === 'allocated' ? b.color : '#334155'}60`,
                      boxShadow: b.status === 'allocated' ? `0 0 6px ${b.color}50` : 'none',
                    }} />
                  <div className="flex-1 min-w-0">
                    <div className="font-mono text-xs flex gap-2">
                      <span className="text-slate-400">{b.start}–{b.start + b.size - 1}</span>
                      <span className="text-slate-600">|</span>
                      <span style={{ color: b.status === 'allocated' ? b.color : b.status === 'os' ? '#94a3b8' : '#475569' }}>
                        {b.name || (b.status === 'free' ? 'FREE' : b.status.toUpperCase())}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-slate-500">{b.size} MB</span>
                  {b.status === 'allocated' && (
                    <button onClick={() => handleFree(b.id)}
                      className="opacity-0 group-hover:opacity-100 font-mono text-xs text-red-neon/60 hover:text-red-neon transition-all">
                      free
                    </button>
                  )}
                </motion.div>
              ))}
            </div>

            {/* Legend */}
            <div className="flex gap-4 mt-3 pt-3 border-t border-border/20">
              {[
                { label: 'OS Kernel', color: '#475569' },
                { label: 'Allocated', color: '#ff6b35' },
                { label: 'Free', color: '#334155' },
              ].map(l => (
                <div key={l.label} className="flex items-center gap-1.5 font-mono text-xs text-slate-500">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ background: l.color }} />
                  {l.label}
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
