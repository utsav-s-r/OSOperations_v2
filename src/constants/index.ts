import type { NavItem } from '@/types';

export const PROCESS_COLORS = [
  '#00f5ff', // cyan
  '#a855f7', // violet
  '#00ff88', // green
  '#ff6b35', // orange
  '#ffd60a', // yellow
  '#ff2d55', // red
  '#38bdf8', // sky
  '#fb7185', // rose
  '#4ade80', // emerald
  '#facc15', // amber
];

export const STATE_COLORS: Record<string, string> = {
  new: '#a855f7',
  ready: '#00f5ff',
  running: '#00ff88',
  waiting: '#ffd60a',
  terminated: '#475569',
};

export const STATE_LABELS: Record<string, string> = {
  new: 'NEW',
  ready: 'READY',
  running: 'RUNNING',
  waiting: 'WAITING',
  terminated: 'TERMINATED',
};

export const SPEED_OPTIONS = [
  { label: '0.25×', value: 0.25 },
  { label: '0.5×', value: 0.5 },
  { label: '1×', value: 1 },
  { label: '2×', value: 2 },
  { label: '5×', value: 5 },
  { label: '∞', value: 999 },
];

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '⬡', description: 'System overview', color: '#00f5ff' },
  { id: 'process-lifecycle', label: 'Process Lifecycle', icon: '◈', description: 'Process state machine', color: '#a855f7' },
  { id: 'cpu-scheduling', label: 'CPU Scheduling', icon: '▶', description: 'Gantt chart & algorithms', color: '#00ff88' },
  { id: 'synchronization', label: 'Synchronization', icon: '⇄', description: 'Mutex, semaphore, problems', color: '#ffd60a' },
  { id: 'deadlock', label: 'Deadlock', icon: '⊗', description: "Banker's algorithm", color: '#ff2d55' },
  { id: 'memory', label: 'Memory Allocation', icon: '▦', description: 'RAM & fragmentation', color: '#ff6b35' },
  { id: 'paging', label: 'Paging & VM', icon: '⊞', description: 'Address translation', color: '#38bdf8' },
  { id: 'page-replacement', label: 'Page Replacement', icon: '↺', description: 'FIFO, LRU, Optimal', color: '#fb7185' },
  { id: 'filesystem', label: 'File System', icon: '⊟', description: 'inode, FAT, allocation', color: '#4ade80' },
  { id: 'disk-scheduling', label: 'Disk Scheduling', icon: '◎', description: 'SCAN, LOOK, C-SCAN', color: '#facc15' },
];

export const DEFAULT_PROCESSES = [
  { name: 'P1', arrivalTime: 0, burstTime: 6, priority: 2 },
  { name: 'P2', arrivalTime: 2, burstTime: 4, priority: 1 },
  { name: 'P3', arrivalTime: 4, burstTime: 7, priority: 3 },
  { name: 'P4', arrivalTime: 6, burstTime: 3, priority: 2 },
  { name: 'P5', arrivalTime: 8, burstTime: 5, priority: 1 },
];

export const SIMULATION_TICK_MS = 800; // ms per simulation unit at 1x speed

export const MAX_PROCESSES = 12;
export const MAX_FRAMES = 8;
export const TOTAL_MEMORY = 1024; // MB
export const OS_MEMORY = 64; // MB reserved for OS
