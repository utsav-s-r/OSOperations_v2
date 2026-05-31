import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { GlassCard, SectionHeader, CyberButton, MetricWidget, ProgressBar } from '@/components/ui';
import { useGlobalStore } from '@/stores/globalStore';
import { cn, randomInt } from '@/utils';

type DiskAlgo = 'FCFS' | 'SSTF' | 'SCAN' | 'CSCAN' | 'LOOK' | 'CLOOK';
const ALGO_DESC: Record<DiskAlgo, string> = {
  FCFS: 'First Come First Served',
  SSTF: 'Shortest Seek Time First',
  SCAN: 'Elevator algorithm (end-to-end)',
  CSCAN: 'Circular SCAN',
  LOOK: 'SCAN without going to end',
  CLOOK: 'Circular LOOK',
};

function computeSeq(queue: number[], head: number, algo: DiskAlgo, maxCyl = 199): { seq: number[]; total: number } {
  let seq = [head], pos = head, total = 0;
  const q = [...queue];

  if (algo === 'FCFS') {
    q.forEach(c => { total += Math.abs(c - pos); pos = c; seq.push(c); });
  } else if (algo === 'SSTF') {
    const rem = [...q];
    while (rem.length > 0) {
      let bestIdx = rem.reduce((bi, c, i) => Math.abs(c - pos) < Math.abs(rem[bi] - pos) ? i : bi, 0);
      const next = rem.splice(bestIdx, 1)[0];
      total += Math.abs(next - pos); pos = next; seq.push(pos);
    }
  } else if (algo === 'SCAN') {
    const up = q.filter(c => c >= pos).sort((a, b) => a - b);
    const down = q.filter(c => c < pos).sort((a, b) => b - a);
    up.forEach(c => { total += Math.abs(c - pos); pos = c; seq.push(c); });
    if (pos < maxCyl) { total += maxCyl - pos; pos = maxCyl; seq.push(pos); }
    down.forEach(c => { total += Math.abs(c - pos); pos = c; seq.push(c); });
  } else if (algo === 'CSCAN') {
    const up = q.filter(c => c >= pos).sort((a, b) => a - b);
    const down = q.filter(c => c < pos).sort((a, b) => a - b);
    up.forEach(c => { total += Math.abs(c - pos); pos = c; seq.push(c); });
    if (pos < maxCyl) { total += maxCyl - pos; pos = maxCyl; seq.push(pos); }
    if (down.length > 0) { total += pos; pos = 0; seq.push(0); down.forEach(c => { total += Math.abs(c - pos); pos = c; seq.push(c); }); }
  } else if (algo === 'LOOK') {
    const up = q.filter(c => c >= pos).sort((a, b) => a - b);
    const down = q.filter(c => c < pos).sort((a, b) => b - a);
    up.forEach(c => { total += Math.abs(c - pos); pos = c; seq.push(c); });
    down.forEach(c => { total += Math.abs(c - pos); pos = c; seq.push(c); });
  } else if (algo === 'CLOOK') {
    const up = q.filter(c => c >= pos).sort((a, b) => a - b);
    const down = q.filter(c => c < pos).sort((a, b) => a - b);
    up.forEach(c => { total += Math.abs(c - pos); pos = c; seq.push(c); });
    if (down.length > 0) {
      total += Math.abs(down[0] - pos); pos = down[0]; seq.push(pos);
      for (let i = 1; i < down.length; i++) { total += Math.abs(down[i] - pos); pos = down[i]; seq.push(pos); }
    }
  }
  return { seq, total };
}

export const DiskScheduling: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>();
  const [algo, setAlgo] = useState<DiskAlgo>('FCFS');
  const [queueInput, setQueueInput] = useState('98, 183, 37, 122, 14, 124, 65, 67');
  const [headInput, setHeadInput] = useState(53);
  const [totalMovement, setTotalMovement] = useState(0);
  const [compareResults, setCompareResults] = useState<{ algo: string; total: number }[]>([]);
  const { addLog } = useGlobalStore();

  const parseQueue = () => queueInput.split(/[\s,]+/).filter(Boolean).map(Number).filter(n => !isNaN(n));

  const drawPath = useCallback((animate = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const queue = parseQueue();
    const { seq, total } = computeSeq(queue, headInput, algo);
    setTotalMovement(total);

    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const padX = 50, padY = 35;
    const plotW = W - padX * 2, plotH = H - padY * 2;

    const uniqueCyls = [...new Set(seq)].sort((a, b) => a - b);
    const getX = (c: number) => {
      const idx = uniqueCyls.indexOf(c);
      return padX + (idx / Math.max(1, uniqueCyls.length - 1)) * plotW;
    };
    const getY = (step: number) => padY + (step / Math.max(1, seq.length - 1)) * plotH;

    ctx.clearRect(0, 0, W, H);

    // Grid lines
    ctx.strokeStyle = 'rgba(26,39,68,0.8)';
    ctx.lineWidth = 1;
    uniqueCyls.forEach((cyl, i) => {
      const x = getX(cyl);
      ctx.beginPath(); ctx.moveTo(x, padY - 10); ctx.lineTo(x, H - padY + 5); ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? '#64748b' : '#475569';
      ctx.font = '10px JetBrains Mono';
      ctx.textAlign = 'center';
      ctx.fillText(cyl.toString(), x, padY - 14);
    });

    // Row lines
    ctx.strokeStyle = 'rgba(26,39,68,0.4)';
    seq.forEach((_, i) => {
      const y = getY(i);
      ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(W - padX, y); ctx.stroke();
    });

    if (!animate) {
      // Draw full path
      ctx.beginPath();
      ctx.strokeStyle = '#00f5ff';
      ctx.lineWidth = 2;
      seq.forEach((c, i) => {
        if (i === 0) ctx.moveTo(getX(c), getY(i));
        else ctx.lineTo(getX(c), getY(i));
      });
      ctx.stroke();

      // Points
      seq.forEach((c, i) => {
        ctx.beginPath();
        ctx.arc(getX(c), getY(i), i === 0 ? 7 : 5, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#00ff88' : '#ff2d55';
        if (i === 0) ctx.strokeStyle = '#00ff88', ctx.lineWidth = 2, ctx.stroke();
        ctx.fill();

        if (i > 0) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '10px JetBrains Mono';
          ctx.textAlign = 'left';
          ctx.fillText(c.toString(), getX(c) + 8, getY(i) + 4);
        }
      });
    } else {
      // Animate
      if (animRef.current) cancelAnimationFrame(animRef.current);
      let startT: number | null = null;
      const duration = seq.length * 350;

      const frame = (now: number) => {
        if (!startT) startT = now;
        const progress = Math.min((now - startT) / duration, 1);
        const curStep = progress * (seq.length - 1);
        const idx = Math.floor(curStep);
        const frac = curStep - idx;

        ctx.clearRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(26,39,68,0.8)'; ctx.lineWidth = 1;
        uniqueCyls.forEach(cyl => {
          const x = getX(cyl);
          ctx.beginPath(); ctx.moveTo(x, padY - 10); ctx.lineTo(x, H - padY + 5); ctx.stroke();
          ctx.fillStyle = '#475569'; ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'center';
          ctx.fillText(cyl.toString(), x, padY - 14);
        });

        ctx.beginPath();
        ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 2;
        for (let i = 0; i <= idx; i++) {
          if (i === 0) ctx.moveTo(getX(seq[i]), getY(i));
          else ctx.lineTo(getX(seq[i]), getY(i));
        }
        if (idx < seq.length - 1) {
          const x = getX(seq[idx]) + (getX(seq[idx + 1]) - getX(seq[idx])) * frac;
          const y = getY(idx) + (getY(idx + 1) - getY(idx)) * frac;
          ctx.lineTo(x, y);
        }
        ctx.stroke();

        for (let i = 0; i <= idx; i++) {
          ctx.beginPath();
          ctx.arc(getX(seq[i]), getY(i), i === 0 ? 7 : 5, 0, Math.PI * 2);
          ctx.fillStyle = i === 0 ? '#00ff88' : '#ff2d55';
          ctx.fill();
          if (i > 0) {
            ctx.fillStyle = '#94a3b8'; ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'left';
            ctx.fillText(seq[i].toString(), getX(seq[i]) + 8, getY(i) + 4);
          }
        }

        if (progress < 1) animRef.current = requestAnimationFrame(frame);
      };
      animRef.current = requestAnimationFrame(frame);
    }
  }, [algo, queueInput, headInput]);

  useEffect(() => {
    drawPath(false);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [drawPath]);

  const handleCompare = () => {
    const queue = parseQueue();
    const results = (['FCFS', 'SSTF', 'SCAN', 'CSCAN', 'LOOK', 'CLOOK'] as DiskAlgo[]).map(a => ({
      algo: a,
      total: computeSeq(queue, headInput, a).total,
    })).sort((a, b) => a.total - b.total);
    setCompareResults(results);
    addLog({ type: 'info', module: 'DISK', message: `Comparison: Best=${results[0].algo}(${results[0].total}), Worst=${results[results.length-1].algo}(${results[results.length-1].total})` });
  };

  const maxTotal = compareResults.length > 0 ? Math.max(...compareResults.map(r => r.total)) : 1;

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <SectionHeader title="Disk Scheduling" subtitle="Animated head movement visualization" color="#facc15" />
        <div className="flex gap-2">
          <CyberButton size="sm" variant="ghost" onClick={() => {
            const q = Array.from({ length: 8 }, () => randomInt(0, 199));
            setQueueInput([...new Set(q)].join(', '));
          }}>⚄ Random Queue</CyberButton>
        </div>
      </div>

      <MetricWidget label="Total Head Movement" value={totalMovement} color="#facc15" sublabel="cylinders" />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Config */}
        <GlassCard className="p-4 space-y-4">
          <SectionHeader title="Configuration" color="#facc15" />

          {/* Algorithms */}
          <div className="space-y-1">
            {(['FCFS', 'SSTF', 'SCAN', 'CSCAN', 'LOOK', 'CLOOK'] as DiskAlgo[]).map(a => (
              <button key={a} onClick={() => setAlgo(a)}
                className={cn(
                  'w-full flex flex-col px-3 py-2 rounded border transition-all text-left',
                  algo === a ? 'bg-yellow-neon/10 border-yellow-neon/50' : 'border-transparent hover:border-border/40'
                )}>
                <span className={cn('font-mono text-xs font-bold', algo === a ? 'text-yellow-neon' : 'text-slate-400')}>
                  {a}
                </span>
                <span className="font-mono text-xs text-slate-600">{ALGO_DESC[a]}</span>
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-xs text-slate-500 uppercase tracking-wider">Request Queue</label>
            <textarea value={queueInput} rows={3}
              onChange={e => setQueueInput(e.target.value)}
              className="w-full bg-surface border border-border/60 rounded px-2 py-1.5 font-mono text-xs text-slate-300
                focus:outline-none focus:border-yellow-neon/60 resize-none transition-all" />
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-xs text-slate-500 uppercase tracking-wider">Initial Head</label>
            <input type="number" min={0} max={199} value={headInput}
              onChange={e => setHeadInput(+e.target.value)}
              className="w-full bg-surface border border-border/60 rounded px-2 py-1.5 font-mono text-sm text-yellow-neon
                focus:outline-none focus:border-yellow-neon/60" />
          </div>

          <CyberButton className="w-full justify-center border-yellow-neon/50 text-yellow-neon hover:bg-yellow-neon/10"
            onClick={() => drawPath(true)}>▶ Animate</CyberButton>
          <CyberButton variant="ghost" className="w-full justify-center" onClick={handleCompare}>
            ⊞ Compare All
          </CyberButton>
        </GlassCard>

        {/* Canvas */}
        <div className="lg:col-span-3 space-y-4">
          <GlassCard className="p-2" style={{ height: 360 }}>
            <canvas ref={canvasRef} className="w-full h-full rounded-lg" style={{ background: 'transparent' }} />
          </GlassCard>

          {/* Comparison */}
          {compareResults.length > 0 && (
            <GlassCard className="p-4">
              <SectionHeader title="Algorithm Comparison" color="#facc15" />
              <div className="space-y-2.5">
                {compareResults.map((r, i) => (
                  <div key={r.algo} className="flex items-center gap-3">
                    <div className="w-14 font-mono text-xs font-bold"
                      style={{ color: i === 0 ? '#00ff88' : i === compareResults.length - 1 ? '#ff2d55' : '#94a3b8' }}>
                      {r.algo}{i === 0 ? ' 🏆' : ''}
                    </div>
                    <div className="flex-1">
                      <ProgressBar
                        value={(r.total / maxTotal) * 100}
                        color={i === 0 ? '#00ff88' : i === compareResults.length - 1 ? '#ff2d55' : '#facc15'}
                        height="h-5"
                      />
                    </div>
                    <div className="font-mono text-xs text-slate-400 w-12 text-right">{r.total}</div>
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
