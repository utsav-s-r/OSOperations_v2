import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard, SectionHeader, CyberButton, MetricWidget } from '@/components/ui';
import { useGlobalStore } from '@/stores/globalStore';
import { cn } from '@/utils';

const PAGE_TABLE: Record<number, number> = { 0: 5, 1: 2, 2: 8, 3: 1, 4: 9, 5: 3, 6: 7, 7: 4, 8: 0, 9: 6 };
const TLB_SIZE = 3;

interface TLBEntry { page: number; frame: number; }
type TranslationStep = { label: string; detail: string; status: 'hit' | 'miss' | 'info' | 'result' };

export const Paging: React.FC = () => {
  const [pageSize, setPageSize] = useState(4096);
  const [logicalAddr, setLogicalAddr] = useState(8500);
  const [tlb, setTlb] = useState<TLBEntry[]>([]);
  const [steps, setSteps] = useState<TranslationStep[]>([]);
  const [physAddr, setPhysAddr] = useState<number | null>(null);
  const [tlbHits, setTlbHits] = useState(0);
  const [tlbMisses, setTlbMisses] = useState(0);
  const [animating, setAnimating] = useState(false);
  const { addLog } = useGlobalStore();

  const translate = async () => {
    setAnimating(true);
    setSteps([]);
    setPhysAddr(null);

    const la = logicalAddr;
    const ps = pageSize;
    const page = Math.floor(la / ps);
    const offset = la % ps;
    const offsetBits = Math.log2(ps);

    const newSteps: TranslationStep[] = [];

    newSteps.push({
      label: 'Step 1 — Parse Logical Address',
      detail: `Address ${la} = Page ${page} | Offset ${offset} (page size = ${ps} = 2^${offsetBits})`,
      status: 'info',
    });
    setSteps([...newSteps]);
    await delay(600);

    // TLB lookup
    const tlbHit = tlb.find(e => e.page === page);
    if (tlbHit) {
      newSteps.push({
        label: 'Step 2 — TLB Lookup: HIT ✓',
        detail: `Page ${page} found in TLB → Frame ${tlbHit.frame} (ultra-fast)`,
        status: 'hit',
      });
      setTlbHits(h => h + 1);
      setSteps([...newSteps]);
      await delay(500);

      const pa = tlbHit.frame * ps + offset;
      newSteps.push({
        label: 'Step 3 — Physical Address',
        detail: `(Frame ${tlbHit.frame} × ${ps}) + Offset ${offset} = ${pa}`,
        status: 'result',
      });
      setPhysAddr(pa);
      setSteps([...newSteps]);
      addLog({ type: 'success', module: 'PAGING', message: `TLB HIT — LA:${la} → PA:${pa} (Page ${page}, Frame ${tlbHit.frame})` });
    } else {
      newSteps.push({
        label: 'Step 2 — TLB Lookup: MISS ✗',
        detail: `Page ${page} not in TLB — must access page table in memory`,
        status: 'miss',
      });
      setTlbMisses(m => m + 1);
      setSteps([...newSteps]);
      await delay(500);

      const frame = PAGE_TABLE[page];
      if (frame === undefined) {
        newSteps.push({
          label: 'Step 3 — PAGE FAULT!',
          detail: `Page ${page} not in page table — OS must load from disk`,
          status: 'miss',
        });
        setSteps([...newSteps]);
        addLog({ type: 'error', module: 'PAGING', message: `PAGE FAULT — Page ${page} not mapped` });
        setAnimating(false);
        return;
      }

      newSteps.push({
        label: 'Step 3 — Page Table Lookup',
        detail: `Page ${page} → Frame ${frame} (memory access penalty ~100 ns)`,
        status: 'info',
      });
      setSteps([...newSteps]);
      await delay(500);

      // Update TLB
      const newTlb = [...tlb];
      if (newTlb.length >= TLB_SIZE) newTlb.shift();
      newTlb.push({ page, frame });
      setTlb(newTlb);

      newSteps.push({
        label: 'Step 4 — TLB Updated',
        detail: `Added Page ${page} → Frame ${frame} to TLB cache`,
        status: 'info',
      });
      setSteps([...newSteps]);
      await delay(400);

      const pa = frame * ps + offset;
      newSteps.push({
        label: 'Step 5 — Physical Address',
        detail: `(Frame ${frame} × ${ps}) + Offset ${offset} = ${pa}`,
        status: 'result',
      });
      setPhysAddr(pa);
      setSteps([...newSteps]);
      addLog({ type: 'success', module: 'PAGING', message: `TLB MISS → LA:${la} → PA:${pa} (Page ${page}, Frame ${frame})` });
    }

    setAnimating(false);
  };

  const total = tlbHits + tlbMisses;
  const hitRate = total > 0 ? ((tlbHits / total) * 100).toFixed(1) : '—';

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <SectionHeader title="Paging & Virtual Memory" subtitle="Address translation with TLB" color="#38bdf8" />
        <CyberButton size="sm" variant="ghost" onClick={() => { setTlb([]); setTlbHits(0); setTlbMisses(0); setSteps([]); setPhysAddr(null); }}>
          ↺ Reset TLB
        </CyberButton>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricWidget label="TLB Hits" value={tlbHits} color="#00ff88" />
        <MetricWidget label="TLB Misses" value={tlbMisses} color="#ff2d55" />
        <MetricWidget label="Hit Rate" value={`${hitRate}%`} color="#00f5ff" />
        <MetricWidget label="TLB Size" value={`${tlb.length}/${TLB_SIZE}`} color="#a855f7" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Controls */}
        <GlassCard className="p-4 space-y-4">
          <SectionHeader title="Translation Input" color="#38bdf8" />

          <div className="space-y-1.5">
            <label className="font-mono text-xs text-slate-500">Logical Address</label>
            <input type="number" min={0} max={40959} value={logicalAddr}
              onChange={e => setLogicalAddr(+e.target.value)}
              className="w-full bg-surface border border-border/60 rounded px-3 py-2 font-mono text-sm text-sky-400
                focus:outline-none focus:border-sky-400/60 transition-all" />
            <div className="font-mono text-xs text-slate-600">
              Binary: {logicalAddr.toString(2).padStart(16, '0')}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-xs text-slate-500">Page Size</label>
            <select value={pageSize} onChange={e => setPageSize(+e.target.value)}
              className="w-full bg-surface border border-border/60 rounded px-3 py-2 font-mono text-sm text-slate-300
                focus:outline-none focus:border-sky-400/60">
              <option value={1024}>1 KB (1024 B)</option>
              <option value={4096}>4 KB (4096 B)</option>
              <option value={8192}>8 KB (8192 B)</option>
            </select>
          </div>

          <div className="space-y-1 p-3 rounded bg-surface/60 border border-border/40 font-mono text-xs">
            <div className="text-slate-500 mb-1">Computed:</div>
            <div className="text-slate-300">Page #: <span className="text-sky-400">{Math.floor(logicalAddr / pageSize)}</span></div>
            <div className="text-slate-300">Offset: <span className="text-violet-bright">{logicalAddr % pageSize}</span></div>
          </div>

          <CyberButton className="w-full justify-center border-sky-400/50 text-sky-400 hover:bg-sky-400/20"
            onClick={translate} disabled={animating}>
            {animating ? '⟳ Translating…' : '▶ Translate Address'}
          </CyberButton>

          {/* TLB */}
          <div>
            <div className="font-mono text-xs text-slate-500 uppercase tracking-wider mb-2">TLB Cache ({tlb.length}/{TLB_SIZE})</div>
            <table className="w-full font-mono text-xs">
              <thead>
                <tr className="text-slate-600 border-b border-border/30">
                  <th className="text-left pb-1">Page</th>
                  <th className="text-right pb-1">Frame</th>
                </tr>
              </thead>
              <tbody>
                {tlb.length === 0
                  ? <tr><td colSpan={2} className="text-slate-700 py-2 text-center">empty</td></tr>
                  : tlb.map((e, i) => (
                    <tr key={i} className="border-b border-border/10">
                      <td className="py-1 text-sky-400">{e.page}</td>
                      <td className="py-1 text-right text-green-neon font-bold">{e.frame}</td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </GlassCard>

        {/* Translation pipeline */}
        <div className="lg:col-span-2 space-y-4">
          {/* Animated address flow */}
          <GlassCard className="p-4">
            <SectionHeader title="Translation Pipeline" color="#38bdf8" />
            <div className="flex items-center justify-between gap-3 flex-wrap">
              {[
                { label: 'Logical Address', value: logicalAddr, color: '#38bdf8' },
                { label: 'Page Number', value: Math.floor(logicalAddr / pageSize), color: '#a855f7' },
                { label: 'Frame Number', value: physAddr !== null ? Math.floor(physAddr / pageSize) : '?', color: '#ffd60a' },
                { label: 'Physical Address', value: physAddr ?? '????', color: '#00ff88' },
              ].map((item, i) => (
                <React.Fragment key={item.label}>
                  <div className="flex flex-col items-center gap-1 flex-1 min-w-[80px]">
                    <div className="font-mono text-xs text-slate-500 text-center">{item.label}</div>
                    <motion.div
                      animate={{ scale: physAddr !== null && item.value !== '?' ? 1.05 : 1 }}
                      className="font-display text-lg font-bold text-center"
                      style={{ color: item.color, textShadow: `0 0 10px ${item.color}60` }}
                    >
                      {item.value}
                    </motion.div>
                  </div>
                  {i < 3 && <div className="text-slate-600 font-mono text-lg">→</div>}
                </React.Fragment>
              ))}
            </div>
          </GlassCard>

          {/* Steps */}
          <GlassCard className="p-4">
            <SectionHeader title="Translation Steps" color="#38bdf8" />
            <div className="space-y-2 min-h-[200px]">
              <AnimatePresence>
                {steps.length === 0 ? (
                  <div className="flex items-center justify-center h-32 text-slate-700 font-mono text-xs">
                    Enter an address and click Translate
                  </div>
                ) : (
                  steps.map((s, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className={cn(
                        'flex gap-3 p-3 rounded border',
                        s.status === 'hit' ? 'bg-green-neon/5 border-green-neon/30' :
                          s.status === 'miss' ? 'bg-red-neon/5 border-red-neon/30' :
                            s.status === 'result' ? 'bg-sky-400/10 border-sky-400/40' :
                              'bg-surface/40 border-border/30'
                      )}
                    >
                      <div className={cn('w-2 h-2 rounded-full mt-1 flex-shrink-0',
                        s.status === 'hit' ? 'bg-green-neon' :
                          s.status === 'miss' ? 'bg-red-neon' :
                            s.status === 'result' ? 'bg-sky-400' : 'bg-slate-600'
                      )} />
                      <div>
                        <div className="font-mono text-xs font-bold text-slate-300">{s.label}</div>
                        <div className="font-mono text-xs text-slate-500 mt-0.5">{s.detail}</div>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </GlassCard>

          {/* Page table */}
          <GlassCard className="p-4">
            <SectionHeader title="Page Table" color="#a855f7" />
            <div className="grid grid-cols-5 gap-1">
              {Object.entries(PAGE_TABLE).map(([page, frame]) => (
                <div key={page} className={cn(
                  'p-2 rounded text-center border transition-all duration-300',
                  Math.floor(logicalAddr / pageSize) === +page && physAddr !== null
                    ? 'bg-violet-bright/20 border-violet-bright/60'
                    : 'bg-surface/40 border-border/30'
                )}>
                  <div className="font-mono text-xs text-slate-500">P{page}</div>
                  <div className="font-mono text-sm font-bold text-violet-bright">{frame}</div>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};

function delay(ms: number) { return new Promise(r => setTimeout(r, ms)); }
