import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type {
  SimulationState, SimulationStatus, SimulationEvent,
  LogEntry, ModuleId,
} from '@/types';
import { generateId, formatTimestamp } from '@/utils';

interface GlobalStore {
  // ── Active module ──────────────────────────────────────
  activeModule: ModuleId;
  setActiveModule: (id: ModuleId) => void;

  // ── Simulation engine ──────────────────────────────────
  simulation: SimulationState;
  setStatus: (s: SimulationStatus) => void;
  tick: () => void;
  setSpeed: (speed: number) => void;
  toggleStepMode: () => void;
  resetSimulation: () => void;

  // ── Event bus ──────────────────────────────────────────
  pushEvent: (event: Omit<SimulationEvent, 'id' | 'time'>) => void;
  clearEvents: () => void;

  // ── Global logs ───────────────────────────────────────
  logs: LogEntry[];
  addLog: (entry: Omit<LogEntry, 'id' | 'timestamp'>) => void;
  clearLogs: () => void;

  // ── UI state ──────────────────────────────────────────
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  analyticsOpen: boolean;
  toggleAnalytics: () => void;
}

const DEFAULT_SIMULATION: SimulationState = {
  status: 'idle',
  clock: 0,
  speed: 1,
  events: [],
  stepMode: false,
};

export const useGlobalStore = create<GlobalStore>()(
  subscribeWithSelector((set, get) => ({
    // ── Active module ──────────────────────────────────────
    activeModule: 'dashboard',
    setActiveModule: (id) => set({ activeModule: id }),

    // ── Simulation engine ──────────────────────────────────
    simulation: DEFAULT_SIMULATION,

    setStatus: (status) =>
      set((s) => ({ simulation: { ...s.simulation, status } })),

    tick: () =>
      set((s) => ({ simulation: { ...s.simulation, clock: s.simulation.clock + 1 } })),

    setSpeed: (speed) =>
      set((s) => ({ simulation: { ...s.simulation, speed } })),

    toggleStepMode: () =>
      set((s) => ({ simulation: { ...s.simulation, stepMode: !s.simulation.stepMode } })),

    resetSimulation: () =>
      set({ simulation: { ...DEFAULT_SIMULATION } }),

    // ── Event bus ──────────────────────────────────────────
    pushEvent: (event) => {
      const { simulation } = get();
      const newEvent: SimulationEvent = {
        ...event,
        id: generateId('evt'),
        time: simulation.clock,
      };
      set((s) => ({
        simulation: {
          ...s.simulation,
          events: [...s.simulation.events.slice(-199), newEvent],
        },
      }));
      get().addLog({
        type: event.severity === 'info' ? 'info'
          : event.severity === 'success' ? 'success'
          : event.severity === 'warning' ? 'warning'
          : 'error',
        module: event.type,
        message: event.message,
      });
    },

    clearEvents: () =>
      set((s) => ({ simulation: { ...s.simulation, events: [] } })),

    // ── Global logs ───────────────────────────────────────
    logs: [],
    addLog: (entry) => {
      const log: LogEntry = {
        ...entry,
        id: generateId('log'),
        timestamp: Date.now(),
      };
      set((s) => ({ logs: [log, ...s.logs].slice(0, 500) }));
    },
    clearLogs: () => set({ logs: [] }),

    // ── UI state ──────────────────────────────────────────
    sidebarCollapsed: false,
    toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    analyticsOpen: true,
    toggleAnalytics: () => set((s) => ({ analyticsOpen: !s.analyticsOpen })),
  }))
);
