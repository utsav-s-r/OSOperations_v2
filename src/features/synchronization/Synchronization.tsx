import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard, SectionHeader, CyberButton, MetricWidget, StatusBadge, ProcessColorDot } from '@/components/ui';
import { useGlobalStore } from '@/stores/globalStore';
import { cn, randomInt } from '@/utils';

type SyncTab = 'race' | 'mutex' | 'semaphore' | 'dining' | 'readers';

const TABS: { id: SyncTab; label: string; color: string }[] = [
  { id: 'race', label: 'Race Condition', color: '#ff2d55' },
  { id: 'mutex', label: 'Mutex Lock', color: '#ffd60a' },
  { id: 'semaphore', label: 'Semaphore', color: '#a855f7' },
  { id: 'dining', label: 'Dining Philosophers', color: '#00ff88' },
  { id: 'readers', label: 'Readers-Writers', color: '#00f5ff' },
];

export const Synchronization: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SyncTab>('race');

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      <SectionHeader title="Synchronization Laboratory" subtitle="Concurrency, locks, and classic problems" color="#ffd60a" />

      {/* Tab bar */}
      <div className="flex gap-1 flex-wrap bg-surface/40 p-1 rounded-lg border border-border/40">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={cn(
              'px-3 py-1.5 rounded font-mono text-xs font-bold uppercase tracking-wider transition-all duration-200',
              activeTab === t.id
                ? 'bg-panel text-white border border-border/60'
                : 'text-slate-500 hover:text-slate-300'
            )}
            style={activeTab === t.id ? { color: t.color, borderColor: `${t.color}40` } : {}}
          >
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'race' && <RaceCondition />}
          {activeTab === 'mutex' && <MutexDemo />}
          {activeTab === 'semaphore' && <SemaphoreDemo />}
          {activeTab === 'dining' && <DiningPhilosophers />}
          {activeTab === 'readers' && <ReadersWriters />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

// ── Race Condition ─────────────────────────────────────────
const RaceCondition: React.FC = () => {
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [counter, setCounter] = useState(0);
  const [expected, setExpected] = useState(0);
  const [running, setRunning] = useState(false);
  const [ops, setOps] = useState<{ pid: number; action: string; value: number; color: string }[]>([]);
  const [threads, setThreads] = useState([
    { id: 1, name: 'T1', color: '#00f5ff', reads: 0, writes: 0 },
    { id: 2, name: 'T2', color: '#a855f7', reads: 0, writes: 0 },
    { id: 3, name: 'T3', color: '#00ff88', reads: 0, writes: 0 },
  ]);
  const counterRef = useRef(0);
  const rafRef = useRef<number>();
  const { addLog } = useGlobalStore();

  const simulate = useCallback(async () => {
    setRunning(true);
    setCounter(0);
    setExpected(0);
    setOps([]);
    counterRef.current = 0;
    let exp = 0;
    const iterations = 20;

    for (let i = 0; i < iterations; i++) {
      const t = threads[randomInt(0, 2)];
      await new Promise(r => setTimeout(r, 100));

      if (syncEnabled) {
        // With mutex: atomic increment
        counterRef.current += 1;
        exp += 1;
        setCounter(counterRef.current);
        setExpected(exp);
        setOps(prev => [...prev.slice(-15), { pid: t.id, action: 'LOCK→INC→UNLOCK', value: counterRef.current, color: t.color }]);
      } else {
        // Without: simulate race — sometimes read stale value
        const read = counterRef.current;
        await new Promise(r => setTimeout(r, 20));
        if (Math.random() > 0.3) {
          counterRef.current = read + 1;
        }
        exp += 1;
        setCounter(counterRef.current);
        setExpected(exp);
        setOps(prev => [...prev.slice(-15), { pid: t.id, action: `READ(${read})→WRITE(${read + 1})`, value: counterRef.current, color: t.color }]);
      }
    }

    setRunning(false);
    const lost = exp - counterRef.current;
    addLog({
      type: lost > 0 ? 'warning' : 'success',
      module: 'SYNC',
      message: `Race demo done. Expected: ${exp}, Got: ${counterRef.current}, Lost updates: ${lost}`,
    });
  }, [syncEnabled, threads]);

  const lost = expected - counter;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <GlassCard className="p-5 space-y-4">
        <SectionHeader title="Race Condition Simulator" color="#ff2d55" />
        <p className="font-mono text-xs text-slate-500">
          Three threads increment a shared counter. Without synchronization, writes can overwrite each other.
        </p>

        <div className="flex items-center justify-between p-3 rounded bg-surface/60 border border-border/40">
          <span className="font-mono text-xs text-slate-400">Synchronization</span>
          <button
            onClick={() => setSyncEnabled(!syncEnabled)}
            className={cn(
              'w-12 h-6 rounded-full relative transition-all duration-300 border',
              syncEnabled ? 'bg-green-neon/30 border-green-neon/60' : 'bg-red-neon/20 border-red-neon/40'
            )}
          >
            <motion.div
              animate={{ x: syncEnabled ? 24 : 2 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="absolute top-0.5 w-4 h-4 rounded-full"
              style={{ background: syncEnabled ? '#00ff88' : '#ff2d55' }}
            />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="glass-panel p-3 text-center">
            <div className="font-mono text-xs text-slate-500 mb-1">Counter</div>
            <motion.div key={counter} initial={{ scale: 1.3 }} animate={{ scale: 1 }}
              className="font-display text-2xl font-bold"
              style={{ color: lost > 0 ? '#ff2d55' : '#00ff88' }}>
              {counter}
            </motion.div>
          </div>
          <div className="glass-panel p-3 text-center">
            <div className="font-mono text-xs text-slate-500 mb-1">Expected</div>
            <div className="font-display text-2xl font-bold text-slate-300">{expected}</div>
          </div>
          <div className="glass-panel p-3 text-center">
            <div className="font-mono text-xs text-slate-500 mb-1">Lost</div>
            <div className="font-display text-2xl font-bold text-red-neon">{lost}</div>
          </div>
        </div>

        <CyberButton
          variant={syncEnabled ? 'green' : 'red'}
          className="w-full justify-center"
          onClick={simulate}
          disabled={running}
          glow
        >
          {running ? '⟳ Running…' : '▶ Simulate (20 ops)'}
        </CyberButton>
      </GlassCard>

      <GlassCard className="p-5">
        <SectionHeader title="Operation Log" color="#ff6b35" />
        <div className="space-y-1 max-h-80 overflow-y-auto">
          <AnimatePresence initial={false}>
            {ops.map((op, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 py-1 px-2 rounded font-mono text-xs border border-transparent hover:border-border/30"
              >
                <ProcessColorDot color={op.color} />
                <span style={{ color: op.color }}>T{op.pid}</span>
                <span className="text-slate-500 flex-1">{op.action}</span>
                <span style={{ color: op.color }}>→ {op.value}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </GlassCard>
    </div>
  );
};

// ── Mutex Demo ─────────────────────────────────────────────
const MutexDemo: React.FC = () => {
  const [locked, setLocked] = useState(false);
  const [owner, setOwner] = useState<string | null>(null);
  const [waitQ, setWaitQ] = useState<string[]>([]);
  const [log, setLog] = useState<{ msg: string; color: string }[]>([]);
  const THREAD_COLORS: Record<string, string> = { T1: '#00f5ff', T2: '#a855f7', T3: '#00ff88' };

  const acquire = (tid: string) => {
    if (!locked) {
      setLocked(true);
      setOwner(tid);
      setLog(l => [...l, { msg: `${tid} acquired mutex lock`, color: THREAD_COLORS[tid] }]);
    } else {
      setWaitQ(q => [...q, tid]);
      setLog(l => [...l, { msg: `${tid} blocked — waiting in queue`, color: '#ffd60a' }]);
    }
  };

  const release = () => {
    if (!locked || !owner) return;
    const prev = owner;
    if (waitQ.length > 0) {
      const next = waitQ[0];
      setWaitQ(q => q.slice(1));
      setOwner(next);
      setLog(l => [...l, { msg: `${prev} released → ${next} acquired`, color: '#00ff88' }]);
    } else {
      setLocked(false);
      setOwner(null);
      setLog(l => [...l, { msg: `${prev} released mutex — now FREE`, color: '#00ff88' }]);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <GlassCard className="p-5 space-y-4">
        <SectionHeader title="Mutex Lock Visualizer" color="#ffd60a" />

        {/* Lock visual */}
        <div className="flex justify-center py-4">
          <motion.div
            animate={{
              scale: locked ? 1.1 : 1,
              boxShadow: locked
                ? '0 0 30px rgba(255,45,85,0.5)'
                : '0 0 20px rgba(0,255,136,0.3)',
            }}
            className="w-24 h-24 rounded-full flex flex-col items-center justify-center border-2 transition-colors duration-500"
            style={{
              borderColor: locked ? '#ff2d55' : '#00ff88',
              background: locked ? 'rgba(255,45,85,0.1)' : 'rgba(0,255,136,0.1)',
            }}
          >
            <span className="text-3xl">{locked ? '🔒' : '🔓'}</span>
            <span className="font-mono text-xs mt-1" style={{ color: locked ? '#ff2d55' : '#00ff88' }}>
              {locked ? 'LOCKED' : 'FREE'}
            </span>
            {owner && <span className="font-mono text-xs text-slate-400">{owner}</span>}
          </motion.div>
        </div>

        {/* Thread buttons */}
        <div className="grid grid-cols-3 gap-2">
          {['T1', 'T2', 'T3'].map(tid => (
            <CyberButton
              key={tid}
              size="sm"
              onClick={() => acquire(tid)}
              disabled={owner === tid || waitQ.includes(tid)}
              style={{ borderColor: `${THREAD_COLORS[tid]}60`, color: THREAD_COLORS[tid] }}
            >
              {tid} Acquire
            </CyberButton>
          ))}
        </div>

        <CyberButton variant="red" className="w-full justify-center" onClick={release} disabled={!locked}>
          Release Lock
        </CyberButton>

        {/* Wait queue */}
        <div className="space-y-1">
          <div className="font-mono text-xs text-slate-500 uppercase tracking-wider">Wait Queue</div>
          <div className="flex gap-2 min-h-[32px]">
            <AnimatePresence>
              {waitQ.length === 0 ? (
                <span className="font-mono text-xs text-slate-700">empty</span>
              ) : (
                waitQ.map((tid, i) => (
                  <motion.div
                    key={`${tid}-${i}`}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="px-2 py-1 rounded font-mono text-xs font-bold"
                    style={{ background: `${THREAD_COLORS[tid]}20`, color: THREAD_COLORS[tid], border: `1px solid ${THREAD_COLORS[tid]}40` }}
                  >
                    {tid}
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <SectionHeader title="Event Log" color="#ffd60a" />
        <div className="space-y-1 max-h-80 overflow-y-auto">
          {log.map((e, i) => (
            <div key={i} className="font-mono text-xs py-1 border-b border-border/20" style={{ color: e.color }}>
              {e.msg}
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

// ── Semaphore Demo ─────────────────────────────────────────
const SemaphoreDemo: React.FC = () => {
  const [max, setMax] = useState(3);
  const [value, setValue] = useState(3);
  const [waitQ, setWaitQ] = useState<string[]>([]);
  const [log, setLog] = useState<{ msg: string; type: 'wait' | 'signal' | 'block' }[]>([]);
  const colors: Record<string, string> = { P1: '#00f5ff', P2: '#a855f7', P3: '#00ff88', P4: '#ff6b35', P5: '#ffd60a' };

  const wait = (pid: string) => {
    if (value > 0) {
      setValue(v => v - 1);
      setLog(l => [...l, { msg: `${pid} wait() → S=${value - 1}`, type: 'wait' }]);
    } else {
      setWaitQ(q => [...q, pid]);
      setLog(l => [...l, { msg: `${pid} blocked (S=0)`, type: 'block' }]);
    }
  };

  const signal = () => {
    if (waitQ.length > 0) {
      const next = waitQ[0];
      setWaitQ(q => q.slice(1));
      setLog(l => [...l, { msg: `signal() → ${next} unblocked, S=${value}`, type: 'signal' }]);
    } else {
      setValue(v => Math.min(max, v + 1));
      setLog(l => [...l, { msg: `signal() → S=${Math.min(max, value + 1)}`, type: 'signal' }]);
    }
  };

  const pct = (value / max) * 100;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <GlassCard className="p-5 space-y-4">
        <SectionHeader title="Counting Semaphore" color="#a855f7" />

        <div className="flex items-center gap-3">
          <label className="font-mono text-xs text-slate-500">Max value:</label>
          <input type="number" min={1} max={8} value={max}
            onChange={e => { setMax(+e.target.value); setValue(+e.target.value); }}
            className="w-16 bg-surface border border-border/60 rounded px-2 py-1 font-mono text-xs text-violet-bright focus:outline-none" />
        </div>

        {/* Semaphore meter */}
        <div className="space-y-2">
          <div className="flex justify-between font-mono text-xs">
            <span className="text-slate-500">Semaphore Value (S)</span>
            <span className="text-violet-bright font-bold">{value} / {max}</span>
          </div>
          <div className="h-4 bg-surface rounded-full overflow-hidden border border-border/40">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #a855f7, #7c3aed)' }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
          <div className="flex gap-1">
            {Array.from({ length: max }, (_, i) => (
              <div key={i} className="flex-1 h-8 rounded flex items-center justify-center border transition-all duration-300"
                style={{
                  background: i < value ? 'rgba(168,85,247,0.2)' : 'rgba(100,116,139,0.1)',
                  borderColor: i < value ? 'rgba(168,85,247,0.5)' : 'rgba(100,116,139,0.2)',
                }}>
                <span className="font-mono text-xs" style={{ color: i < value ? '#a855f7' : '#475569' }}>
                  {i < value ? '●' : '○'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Process buttons */}
        <div className="flex flex-wrap gap-2">
          {['P1', 'P2', 'P3', 'P4', 'P5'].map(pid => (
            <CyberButton key={pid} size="sm" onClick={() => wait(pid)}
              style={{ borderColor: `${colors[pid]}60`, color: colors[pid] }}>
              {pid} wait()
            </CyberButton>
          ))}
        </div>
        <CyberButton variant="green" className="w-full justify-center" onClick={signal}>
          signal() ↑
        </CyberButton>

        {/* Wait queue */}
        <div>
          <div className="font-mono text-xs text-slate-500 mb-1">Blocked Queue</div>
          <div className="flex gap-1.5 flex-wrap min-h-[28px]">
            {waitQ.length === 0
              ? <span className="font-mono text-xs text-slate-700">empty</span>
              : waitQ.map((pid, i) => (
                <span key={i} className="px-2 py-0.5 rounded font-mono text-xs"
                  style={{ background: `${colors[pid]}20`, color: colors[pid], border: `1px solid ${colors[pid]}40` }}>
                  {pid}
                </span>
              ))
            }
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <SectionHeader title="Operation Log" color="#a855f7" />
        <div className="space-y-1 max-h-80 overflow-y-auto">
          {log.map((e, i) => (
            <div key={i} className={cn('font-mono text-xs py-1 border-b border-border/20',
              e.type === 'wait' ? 'text-cyan' : e.type === 'signal' ? 'text-green-neon' : 'text-yellow-neon')}>
              {e.msg}
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

// ── Dining Philosophers ────────────────────────────────────
type PhilState = 'thinking' | 'hungry' | 'eating';
const PHIL_COLORS = ['#00f5ff', '#a855f7', '#00ff88', '#ff6b35', '#ffd60a'];

const DiningPhilosophers: React.FC = () => {
  const N = 5;
  const [states, setStates] = useState<PhilState[]>(Array(N).fill('thinking'));
  const [forks, setForks] = useState<(number | null)[]>(Array(N).fill(null)); // fork[i] held by philosopher id or null
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const rafRef = useRef<ReturnType<typeof setTimeout>>();

  const leftFork = (i: number) => i;
  const rightFork = (i: number) => (i + 1) % N;

  const tryEat = useCallback((i: number, curForks: (number | null)[], curStates: PhilState[]) => {
    const lf = leftFork(i);
    const rf = rightFork(i);
    if (curForks[lf] === null && curForks[rf] === null) {
      const newForks = [...curForks];
      const newStates = [...curStates];
      newForks[lf] = i;
      newForks[rf] = i;
      newStates[i] = 'eating';
      return { forks: newForks, states: newStates, success: true };
    }
    return { forks: curForks, states: curStates, success: false };
  }, []);

  const step = useCallback(() => {
    setStates(prev => {
      const next = [...prev] as PhilState[];
      setForks(prevF => {
        const nextF = [...prevF];
        const i = randomInt(0, N - 1);

        if (next[i] === 'thinking') {
          next[i] = 'hungry';
          setLog(l => [...l.slice(-20), `P${i} became hungry`]);
        } else if (next[i] === 'hungry') {
          const lf = leftFork(i), rf = rightFork(i);
          if (nextF[lf] === null && nextF[rf] === null) {
            nextF[lf] = i; nextF[rf] = i;
            next[i] = 'eating';
            setLog(l => [...l.slice(-20), `P${i} picked up forks ${lf},${rf} — EATING`]);
          } else {
            setLog(l => [...l.slice(-20), `P${i} waiting — forks busy`]);
          }
        } else if (next[i] === 'eating') {
          const lf = leftFork(i), rf = rightFork(i);
          nextF[lf] = null; nextF[rf] = null;
          next[i] = 'thinking';
          setLog(l => [...l.slice(-20), `P${i} put down forks — THINKING`]);
        }
        return nextF;
      });
      return next;
    });
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(step, 700);
    return () => clearInterval(t);
  }, [running, step]);

  // SVG layout — place N philosophers in a circle
  const cx = 200, cy = 180, r = 110, forkR = 70;
  const philPos = (i: number) => {
    const angle = (i * 2 * Math.PI / N) - Math.PI / 2;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };
  const forkPos = (i: number) => {
    const angle = ((i + 0.5) * 2 * Math.PI / N) - Math.PI / 2;
    return { x: cx + forkR * Math.cos(angle), y: cy + forkR * Math.sin(angle) };
  };

  const stateColor = (s: PhilState) =>
    s === 'eating' ? '#00ff88' : s === 'hungry' ? '#ffd60a' : '#475569';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <GlassCard className="p-5">
        <SectionHeader title="Dining Philosophers" color="#00ff88" />
        <svg viewBox="0 0 400 360" className="w-full" style={{ maxHeight: 340 }}>
          {/* Center table */}
          <circle cx={cx} cy={cy} r={50} fill="rgba(0,245,255,0.05)" stroke="rgba(0,245,255,0.2)" strokeWidth="1" />
          <text x={cx} y={cy + 4} textAnchor="middle" fill="rgba(0,245,255,0.4)" fontSize="10" fontFamily="monospace">TABLE</text>

          {/* Forks */}
          {Array.from({ length: N }, (_, i) => {
            const p = forkPos(i);
            const held = forks[i] !== null;
            return (
              <g key={`fork-${i}`}>
                <motion.circle cx={p.x} cy={p.y} r={8}
                  fill={held ? 'rgba(255,107,53,0.3)' : 'rgba(100,116,139,0.2)'}
                  stroke={held ? '#ff6b35' : '#475569'} strokeWidth="1"
                  animate={{ scale: held ? 1.2 : 1 }} />
                <text x={p.x} y={p.y + 4} textAnchor="middle" fill={held ? '#ff6b35' : '#475569'} fontSize="8" fontFamily="monospace">F{i}</text>
              </g>
            );
          })}

          {/* Philosophers */}
          {Array.from({ length: N }, (_, i) => {
            const p = philPos(i);
            const s = states[i];
            const c = stateColor(s);
            return (
              <g key={`phil-${i}`}>
                <motion.circle cx={p.x} cy={p.y} r={22}
                  fill={`${PHIL_COLORS[i]}20`}
                  stroke={PHIL_COLORS[i]}
                  strokeWidth={s === 'eating' ? 2 : 1}
                  animate={{ scale: s === 'eating' ? 1.1 : 1 }}
                  style={{ filter: s === 'eating' ? `drop-shadow(0 0 8px ${PHIL_COLORS[i]})` : 'none' }}
                />
                <text x={p.x} y={p.y - 4} textAnchor="middle" fill={PHIL_COLORS[i]} fontSize="11" fontFamily="monospace" fontWeight="bold">P{i}</text>
                <text x={p.x} y={p.y + 8} textAnchor="middle" fill={c} fontSize="7" fontFamily="monospace">{s.toUpperCase()}</text>
              </g>
            );
          })}
        </svg>

        <div className="flex gap-2 mt-2">
          <CyberButton variant={running ? 'red' : 'green'} className="flex-1 justify-center"
            onClick={() => setRunning(r => !r)}>
            {running ? '⏸ Pause' : '▶ Start'}
          </CyberButton>
          <CyberButton variant="ghost" onClick={() => {
            setStates(Array(N).fill('thinking'));
            setForks(Array(N).fill(null));
            setRunning(false);
          }}>↺</CyberButton>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <SectionHeader title="State Table & Log" color="#00ff88" />
        <div className="grid grid-cols-5 gap-1 mb-4">
          {states.map((s, i) => (
            <div key={i} className="glass-panel p-2 text-center">
              <div className="font-mono text-xs font-bold" style={{ color: PHIL_COLORS[i] }}>P{i}</div>
              <div className="font-mono text-xs mt-1" style={{ color: stateColor(s) }}>{s.slice(0, 5).toUpperCase()}</div>
            </div>
          ))}
        </div>
        <div className="space-y-0.5 max-h-56 overflow-y-auto">
          {[...log].reverse().map((e, i) => (
            <div key={i} className="font-mono text-xs py-0.5 text-slate-400 border-b border-border/10">{e}</div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

// ── Readers-Writers ────────────────────────────────────────
const ReadersWriters: React.FC = () => {
  const [readers, setReaders] = useState(0);
  const [writing, setWriting] = useState(false);
  const [readerQ, setReaderQ] = useState<number[]>([]);
  const [writerQ, setWriterQ] = useState<number[]>([]);
  const [log, setLog] = useState<{ msg: string; type: string }[]>([]);
  const [data, setData] = useState('Hello, World!');
  let rId = useRef(1), wId = useRef(1);

  const startRead = () => {
    if (!writing) {
      const id = rId.current++;
      setReaders(r => r + 1);
      setLog(l => [...l.slice(-20), { msg: `Reader R${id} started reading`, type: 'read' }]);
      setTimeout(() => {
        setReaders(r => Math.max(0, r - 1));
        setLog(l => [...l.slice(-20), { msg: `Reader R${id} finished reading`, type: 'done' }]);
      }, randomInt(1500, 3000));
    } else {
      const id = rId.current++;
      setReaderQ(q => [...q, id]);
      setLog(l => [...l.slice(-20), { msg: `Reader R${id} blocked (writer active)`, type: 'block' }]);
    }
  };

  const startWrite = () => {
    if (!writing && readers === 0) {
      const id = wId.current++;
      setWriting(true);
      setLog(l => [...l.slice(-20), { msg: `Writer W${id} acquired write lock`, type: 'write' }]);
      setTimeout(() => {
        setData(d => d + '!');
        setWriting(false);
        setLog(l => [...l.slice(-20), { msg: `Writer W${id} released lock`, type: 'done' }]);
        if (readerQ.length > 0) {
          const unblocked = readerQ.slice(0, 2);
          setReaderQ(q => q.slice(2));
          setReaders(r => r + unblocked.length);
          setLog(l => [...l.slice(-20), { msg: `Readers ${unblocked.map(id => 'R' + id).join(',')} unblocked`, type: 'read' }]);
        }
      }, randomInt(1500, 2500));
    } else {
      const id = wId.current++;
      setWriterQ(q => [...q, id]);
      setLog(l => [...l.slice(-20), { msg: `Writer W${id} blocked (${writing ? 'writer' : 'readers'} active)`, type: 'block' }]);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <GlassCard className="p-5 space-y-4">
        <SectionHeader title="Readers-Writers Problem" color="#00f5ff" />

        {/* Shared resource */}
        <div className="p-4 rounded-lg border text-center transition-all duration-500"
          style={{
            borderColor: writing ? '#ff2d55' : readers > 0 ? '#00f5ff40' : '#1a2744',
            background: writing ? 'rgba(255,45,85,0.08)' : readers > 0 ? 'rgba(0,245,255,0.05)' : 'transparent',
            boxShadow: writing ? '0 0 20px rgba(255,45,85,0.2)' : readers > 0 ? '0 0 15px rgba(0,245,255,0.1)' : 'none',
          }}>
          <div className="font-mono text-xs text-slate-500 mb-1">SHARED RESOURCE</div>
          <div className="font-mono text-sm font-bold text-slate-300 mb-2">"{data}"</div>
          <div className="flex justify-center gap-4 font-mono text-xs">
            <span style={{ color: '#00f5ff' }}>Active Readers: <strong>{readers}</strong></span>
            <span style={{ color: writing ? '#ff2d55' : '#475569' }}>
              {writing ? '✎ WRITING' : 'No Writer'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="font-mono text-xs text-slate-500">Reader Queue ({readerQ.length})</div>
            <div className="flex flex-wrap gap-1 min-h-[24px]">
              {readerQ.map((id, i) => (
                <span key={i} className="px-1.5 py-0.5 rounded font-mono text-xs text-cyan bg-cyan/10 border border-cyan/30">R{id}</span>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-xs text-slate-500">Writer Queue ({writerQ.length})</div>
            <div className="flex flex-wrap gap-1 min-h-[24px]">
              {writerQ.map((id, i) => (
                <span key={i} className="px-1.5 py-0.5 rounded font-mono text-xs text-red-neon bg-red-neon/10 border border-red-neon/30">W{id}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <CyberButton variant="cyan" className="flex-1 justify-center" onClick={startRead}>
            + Reader
          </CyberButton>
          <CyberButton variant="red" className="flex-1 justify-center" onClick={startWrite}>
            ✎ Writer
          </CyberButton>
        </div>
      </GlassCard>

      <GlassCard className="p-5">
        <SectionHeader title="Event Log" color="#00f5ff" />
        <div className="space-y-0.5 max-h-80 overflow-y-auto">
          {[...log].reverse().map((e, i) => (
            <div key={i} className={cn('font-mono text-xs py-1 border-b border-border/10',
              e.type === 'read' ? 'text-cyan/80' :
                e.type === 'write' ? 'text-red-neon/80' :
                  e.type === 'block' ? 'text-yellow-neon/80' : 'text-slate-500')}>
              {e.msg}
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};
