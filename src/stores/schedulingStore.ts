import { create } from 'zustand';
import type {
  Process, SchedulingAlgorithm, SchedulerConfig,
  GanttEntry, SchedulingMetrics,
} from '@/types';
import { useGlobalStore } from './globalStore';

interface SchedulingStore {
  config: SchedulerConfig;
  inputProcesses: ProcessInput[];
  ganttChart: GanttEntry[];
  metrics: SchedulingMetrics | null;
  completedProcesses: Process[];
  isRunning: boolean;
  currentTime: number;
  stepIndex: number;
  allSteps: GanttEntry[];

  setAlgorithm: (algo: SchedulingAlgorithm) => void;
  setQuantum: (q: number) => void;
  addInputProcess: (p: ProcessInput) => void;
  removeInputProcess: (id: string) => void;
  updateInputProcess: (id: string, field: keyof ProcessInput, value: number | string) => void;
  randomizeInputs: () => void;
  runSimulation: () => void;
  stepForward: () => void;
  reset: () => void;
}

export interface ProcessInput {
  id: string;
  name: string;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  color: string;
}

const COLORS = ['#00f5ff','#a855f7','#00ff88','#ff6b35','#ffd60a','#ff2d55','#38bdf8','#fb7185','#4ade80','#facc15'];

function makeInput(index: number, name: string, at: number, bt: number, pr: number): ProcessInput {
  return {
    id: `inp-${Date.now()}-${index}`,
    name,
    arrivalTime: at,
    burstTime: bt,
    priority: pr,
    color: COLORS[index % COLORS.length],
  };
}

// ── Scheduling Algorithms ─────────────────────────────────
function runFCFS(procs: ProcessInput[]): GanttEntry[] {
  const sorted = [...procs].sort((a, b) => a.arrivalTime - b.arrivalTime);
  const gantt: GanttEntry[] = [];
  let time = 0;
  for (const p of sorted) {
    if (time < p.arrivalTime) time = p.arrivalTime;
    gantt.push({ processId: p.id, pid: procs.indexOf(p) + 1, name: p.name, color: p.color, start: time, end: time + p.burstTime });
    time += p.burstTime;
  }
  return gantt;
}

function runSJF(procs: ProcessInput[]): GanttEntry[] {
  const gantt: GanttEntry[] = [];
  const remaining = procs.map(p => ({ ...p, rem: p.burstTime, done: false }));
  let time = 0;
  let completed = 0;

  while (completed < procs.length) {
    const available = remaining.filter(p => !p.done && p.arrivalTime <= time);
    if (available.length === 0) { time++; continue; }
    available.sort((a, b) => a.rem - b.rem || a.arrivalTime - b.arrivalTime);
    const p = available[0];
    gantt.push({ processId: p.id, pid: procs.indexOf(procs.find(x => x.id === p.id)!) + 1, name: p.name, color: p.color, start: time, end: time + p.rem });
    time += p.rem;
    p.done = true;
    completed++;
  }
  return gantt;
}

function runSRTF(procs: ProcessInput[]): GanttEntry[] {
  const gantt: GanttEntry[] = [];
  const remaining = procs.map(p => ({ ...p, rem: p.burstTime, done: false }));
  let time = 0;
  let lastId = '';
  let lastStart = 0;
  const total = procs.length;
  let done = 0;
  const maxTime = procs.reduce((s, p) => s + p.burstTime, 0) + procs.reduce((m, p) => Math.max(m, p.arrivalTime), 0);

  while (done < total && time <= maxTime) {
    const available = remaining.filter(p => !p.done && p.arrivalTime <= time);
    if (available.length === 0) { time++; continue; }
    available.sort((a, b) => a.rem - b.rem);
    const cur = available[0];
    if (cur.id !== lastId) {
      if (lastId) {
        const prev = remaining.find(p => p.id === lastId);
        if (prev) gantt.push({ processId: prev.id, pid: procs.findIndex(x => x.id === prev.id) + 1, name: prev.name, color: prev.color, start: lastStart, end: time });
      }
      lastId = cur.id;
      lastStart = time;
    }
    cur.rem--;
    time++;
    if (cur.rem === 0) {
      cur.done = true;
      done++;
      gantt.push({ processId: cur.id, pid: procs.findIndex(x => x.id === cur.id) + 1, name: cur.name, color: cur.color, start: lastStart, end: time });
      lastId = '';
    }
  }
  return mergeGantt(gantt);
}

function runRoundRobin(procs: ProcessInput[], quantum: number): GanttEntry[] {
  const gantt: GanttEntry[] = [];
  const q = procs.map(p => ({ ...p, rem: p.burstTime })).sort((a, b) => a.arrivalTime - b.arrivalTime);
  const queue: typeof q = [];
  let time = 0;
  let idx = 0;

  while (queue.length > 0 || idx < q.length) {
    while (idx < q.length && q[idx].arrivalTime <= time) queue.push(q[idx++]);
    if (queue.length === 0) { time = q[idx].arrivalTime; continue; }
    const p = queue.shift()!;
    const exec = Math.min(p.rem, quantum);
    gantt.push({ processId: p.id, pid: procs.findIndex(x => x.id === p.id) + 1, name: p.name, color: p.color, start: time, end: time + exec });
    time += exec;
    p.rem -= exec;
    while (idx < q.length && q[idx].arrivalTime <= time) queue.push(q[idx++]);
    if (p.rem > 0) queue.push(p);
  }
  return gantt;
}

function runPriority(procs: ProcessInput[]): GanttEntry[] {
  const gantt: GanttEntry[] = [];
  const remaining = procs.map(p => ({ ...p, done: false }));
  let time = 0;
  let done = 0;

  while (done < procs.length) {
    const available = remaining.filter(p => !p.done && p.arrivalTime <= time);
    if (available.length === 0) { time++; continue; }
    available.sort((a, b) => a.priority - b.priority);
    const p = available[0];
    gantt.push({ processId: p.id, pid: procs.indexOf(procs.find(x => x.id === p.id)!) + 1, name: p.name, color: p.color, start: time, end: time + p.burstTime });
    time += p.burstTime;
    p.done = true;
    done++;
  }
  return gantt;
}

function mergeGantt(gantt: GanttEntry[]): GanttEntry[] {
  if (gantt.length === 0) return gantt;
  const merged: GanttEntry[] = [gantt[0]];
  for (let i = 1; i < gantt.length; i++) {
    const last = merged[merged.length - 1];
    if (last.processId === gantt[i].processId && last.end === gantt[i].start) {
      last.end = gantt[i].end;
    } else {
      merged.push(gantt[i]);
    }
  }
  return merged;
}

function computeMetrics(inputs: ProcessInput[], gantt: GanttEntry[]): SchedulingMetrics {
  let totalWait = 0, totalTA = 0, totalResp = 0;

  for (const p of inputs) {
    const myBars = gantt.filter(g => g.processId === p.id);
    if (myBars.length === 0) continue;
    const finish = myBars[myBars.length - 1].end;
    const start = myBars[0].start;
    const ta = finish - p.arrivalTime;
    const wt = ta - p.burstTime;
    const resp = start - p.arrivalTime;
    totalWait += Math.max(0, wt);
    totalTA += ta;
    totalResp += Math.max(0, resp);
  }

  const n = inputs.length || 1;
  const totalTime = gantt.length > 0 ? gantt[gantt.length - 1].end : 1;
  const busyTime = gantt.reduce((s, g) => s + (g.end - g.start), 0);

  return {
    avgWaitingTime: totalWait / n,
    avgTurnaroundTime: totalTA / n,
    avgResponseTime: totalResp / n,
    cpuUtilization: (busyTime / totalTime) * 100,
    throughput: n / totalTime,
  };
}

export const useSchedulingStore = create<SchedulingStore>((set, get) => ({
  config: { algorithm: 'FCFS', quantum: 3, preemptive: false },
  inputProcesses: [
    makeInput(0, 'P1', 0, 6, 2),
    makeInput(1, 'P2', 2, 4, 1),
    makeInput(2, 'P3', 4, 7, 3),
    makeInput(3, 'P4', 6, 3, 2),
    makeInput(4, 'P5', 8, 5, 1),
  ],
  ganttChart: [],
  metrics: null,
  completedProcesses: [],
  isRunning: false,
  currentTime: 0,
  stepIndex: 0,
  allSteps: [],

  setAlgorithm: (algorithm) =>
    set((s) => ({ config: { ...s.config, algorithm }, ganttChart: [], metrics: null })),

  setQuantum: (quantum) =>
    set((s) => ({ config: { ...s.config, quantum } })),

  addInputProcess: (p) =>
    set((s) => ({ inputProcesses: [...s.inputProcesses, p] })),

  removeInputProcess: (id) =>
    set((s) => ({ inputProcesses: s.inputProcesses.filter((p) => p.id !== id) })),

  updateInputProcess: (id, field, value) =>
    set((s) => ({
      inputProcesses: s.inputProcesses.map((p) =>
        p.id === id ? { ...p, [field]: value } : p
      ),
    })),

  randomizeInputs: () => {
    const count = 4 + Math.floor(Math.random() * 4);
    const inputs = Array.from({ length: count }, (_, i) =>
      makeInput(i, `P${i + 1}`,
        Math.floor(Math.random() * count * 2),
        1 + Math.floor(Math.random() * 12),
        1 + Math.floor(Math.random() * 5)
      )
    );
    set({ inputProcesses: inputs, ganttChart: [], metrics: null });
  },

  runSimulation: () => {
    const { config, inputProcesses } = get();
    if (inputProcesses.length === 0) return;

    let gantt: GanttEntry[] = [];
    switch (config.algorithm) {
      case 'FCFS': gantt = runFCFS(inputProcesses); break;
      case 'SJF': gantt = runSJF(inputProcesses); break;
      case 'SRTF': gantt = runSRTF(inputProcesses); break;
      case 'RoundRobin': gantt = runRoundRobin(inputProcesses, config.quantum); break;
      case 'Priority': gantt = runPriority(inputProcesses); break;
      case 'MultilevelQueue': gantt = runPriority(inputProcesses); break;
    }

    const metrics = computeMetrics(inputProcesses, gantt);
    set({ ganttChart: gantt, metrics, allSteps: gantt, stepIndex: gantt.length, isRunning: false });

    useGlobalStore.getState().addLog({
      type: 'success',
      module: 'CPU_SCHED',
      message: `${config.algorithm} simulation complete — ${gantt.length} entries, Avg Wait: ${metrics.avgWaitingTime.toFixed(2)}`,
    });
  },

  stepForward: () => {
    const { allSteps, stepIndex, inputProcesses, config } = get();
    let steps = allSteps;

    if (steps.length === 0) {
      let gantt: GanttEntry[] = [];
      switch (config.algorithm) {
        case 'FCFS': gantt = runFCFS(inputProcesses); break;
        case 'SJF': gantt = runSJF(inputProcesses); break;
        case 'SRTF': gantt = runSRTF(inputProcesses); break;
        case 'RoundRobin': gantt = runRoundRobin(inputProcesses, config.quantum); break;
        case 'Priority': gantt = runPriority(inputProcesses); break;
        default: gantt = runFCFS(inputProcesses);
      }
      steps = gantt;
      set({ allSteps: gantt, stepIndex: 0 });
    }

    const next = stepIndex + 1;
    if (next > steps.length) return;
    const visible = steps.slice(0, next);
    const metrics = next === steps.length ? computeMetrics(inputProcesses, visible) : null;
    set({ ganttChart: visible, stepIndex: next, metrics: metrics ?? get().metrics });
  },

  reset: () =>
    set({ ganttChart: [], metrics: null, isRunning: false, currentTime: 0, stepIndex: 0, allSteps: [] }),
}));
