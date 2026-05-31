import { create } from 'zustand';
import type { Process, ProcessState } from '@/types';
import { createProcess, generateId, getProcessColor, generateRandomProcesses } from '@/utils';
import { useGlobalStore } from './globalStore';

interface ProcessStore {
  processes: Process[];
  selectedProcessId: string | null;
  nextPid: number;

  addProcess: (name: string, arrival: number, burst: number, priority: number) => void;
  removeProcess: (id: string) => void;
  updateProcessState: (id: string, state: ProcessState) => void;
  selectProcess: (id: string | null) => void;
  randomizeProcesses: () => void;
  clearProcesses: () => void;
  loadDefaultProcesses: () => void;
}

export const useProcessStore = create<ProcessStore>((set, get) => ({
  processes: [],
  selectedProcessId: null,
  nextPid: 1,

  addProcess: (name, arrival, burst, priority) => {
    const { nextPid, processes } = get();
    const proc = createProcess(nextPid, name, arrival, burst, priority, processes.length);
    set((s) => ({ processes: [...s.processes, proc], nextPid: s.nextPid + 1 }));
    useGlobalStore.getState().addLog({
      type: 'success',
      module: 'PROCESS',
      message: `Process ${name} (PID ${nextPid}) created — Burst: ${burst}, Priority: ${priority}`,
    });
  },

  removeProcess: (id) =>
    set((s) => ({ processes: s.processes.filter((p) => p.id !== id) })),

  updateProcessState: (id, state) =>
    set((s) => ({
      processes: s.processes.map((p) =>
        p.id === id ? { ...p, state } : p
      ),
    })),

  selectProcess: (id) => set({ selectedProcessId: id }),

  randomizeProcesses: () => {
    const defs = generateRandomProcesses(5 + Math.floor(Math.random() * 4));
    set({ processes: [], nextPid: 1 });
    defs.forEach((d, i) => {
      const proc = createProcess(i + 1, d.name, d.arrivalTime, d.burstTime, d.priority, i);
      set((s) => ({ processes: [...s.processes, proc], nextPid: s.nextPid + 1 }));
    });
    useGlobalStore.getState().addLog({
      type: 'info',
      module: 'PROCESS',
      message: `Generated ${defs.length} random processes`,
    });
  },

  clearProcesses: () => set({ processes: [], nextPid: 1, selectedProcessId: null }),

  loadDefaultProcesses: () => {
    const defaults = [
      { name: 'init', arrival: 0, burst: 5, priority: 1 },
      { name: 'bash', arrival: 1, burst: 8, priority: 2 },
      { name: 'chrome', arrival: 2, burst: 12, priority: 3 },
      { name: 'vim', arrival: 3, burst: 4, priority: 2 },
      { name: 'gcc', arrival: 5, burst: 9, priority: 1 },
    ];
    set({ processes: [], nextPid: 1 });
    defaults.forEach((d, i) => {
      const proc = createProcess(i + 1, d.name, d.arrival, d.burst, d.priority, i);
      set((s) => ({ processes: [...s.processes, proc], nextPid: s.nextPid + 1 }));
    });
  },
}));
