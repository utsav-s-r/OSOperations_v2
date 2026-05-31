// ============================================================
// CORE TYPES — OS Simulation Platform
// ============================================================

// --- Process Types ---
export type ProcessState = 'new' | 'ready' | 'running' | 'waiting' | 'terminated';

export interface Process {
  id: string;
  pid: number;
  name: string;
  state: ProcessState;
  color: string;
  arrivalTime: number;
  burstTime: number;
  remainingTime: number;
  priority: number;
  memorySize: number;
  waitingTime: number;
  turnaroundTime: number;
  responseTime: number;
  startTime: number | null;
  finishTime: number | null;
  ioRequests: IoRequest[];
  registers: ProcessRegisters;
  programCounter: number;
}

export interface IoRequest {
  at: number; // cpu time when I/O occurs
  duration: number;
}

export interface ProcessRegisters {
  ax: number;
  bx: number;
  cx: number;
  dx: number;
  sp: number;
  pc: number;
}

// --- Scheduling Types ---
export type SchedulingAlgorithm = 'FCFS' | 'SJF' | 'SRTF' | 'RoundRobin' | 'Priority' | 'MultilevelQueue';

export interface SchedulerConfig {
  algorithm: SchedulingAlgorithm;
  quantum: number;
  preemptive: boolean;
}

export interface GanttEntry {
  processId: string;
  pid: number;
  name: string;
  color: string;
  start: number;
  end: number;
}

export interface SchedulingMetrics {
  avgWaitingTime: number;
  avgTurnaroundTime: number;
  avgResponseTime: number;
  cpuUtilization: number;
  throughput: number;
}

// --- Simulation Engine Types ---
export type SimulationStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface SimulationEvent {
  id: string;
  time: number;
  type: SimulationEventType;
  payload: Record<string, unknown>;
  message: string;
  severity: 'info' | 'success' | 'warning' | 'error';
}

export type SimulationEventType =
  | 'PROCESS_CREATED'
  | 'PROCESS_ADMITTED'
  | 'PROCESS_SCHEDULED'
  | 'PROCESS_PREEMPTED'
  | 'PROCESS_WAITING'
  | 'PROCESS_RESUMED'
  | 'PROCESS_COMPLETED'
  | 'CONTEXT_SWITCH'
  | 'IO_REQUEST'
  | 'IO_COMPLETE'
  | 'TIMER_INTERRUPT'
  | 'PAGE_FAULT'
  | 'PAGE_REPLACED'
  | 'MEMORY_ALLOCATED'
  | 'MEMORY_FREED'
  | 'DEADLOCK_DETECTED'
  | 'DISK_REQUEST'
  | 'DISK_SERVED';

export interface SimulationState {
  status: SimulationStatus;
  clock: number;
  speed: number; // multiplier: 0.25 | 0.5 | 1 | 2 | 5
  events: SimulationEvent[];
  stepMode: boolean;
}

// --- Memory Types ---
export type MemoryBlockStatus = 'free' | 'allocated' | 'os' | 'fragmented';
export type AllocationStrategy = 'FirstFit' | 'BestFit' | 'WorstFit' | 'NextFit';

export interface MemoryBlock {
  id: string;
  start: number;
  size: number;
  status: MemoryBlockStatus;
  processId?: string;
  processName?: string;
  color?: string;
}

export interface PageTableEntry {
  pageNumber: number;
  frameNumber: number | null;
  valid: boolean;
  dirty: boolean;
  referenced: boolean;
  lastUsed: number;
  frequency: number;
}

export interface TLBEntry {
  pageNumber: number;
  frameNumber: number;
  valid: boolean;
}

// --- Page Replacement Types ---
export type PageReplacementAlgorithm = 'FIFO' | 'LRU' | 'Optimal' | 'LFU' | 'Clock';

export interface PageReplacementState {
  frames: (number | null)[];
  referenceString: number[];
  currentIndex: number;
  hits: number;
  faults: number;
  algorithm: PageReplacementAlgorithm;
  history: PageReplacementStep[];
}

export interface PageReplacementStep {
  page: number;
  isHit: boolean;
  evicted: number | null;
  frames: (number | null)[];
  frameIndex: number;
}

// --- Disk Scheduling Types ---
export type DiskAlgorithm = 'FCFS' | 'SSTF' | 'SCAN' | 'CSCAN' | 'LOOK' | 'CLOOK';

export interface DiskRequest {
  id: string;
  cylinder: number;
  serviced: boolean;
}

// --- Synchronization Types ---
export type SyncPrimitive = 'Mutex' | 'Semaphore' | 'Monitor';

export interface SemaphoreState {
  id: string;
  name: string;
  value: number;
  maxValue: number;
  waitingQueue: string[]; // process ids
}

export interface MutexState {
  id: string;
  name: string;
  locked: boolean;
  owner: string | null;
  waitingQueue: string[];
}

// --- Deadlock Types ---
export interface Resource {
  id: string;
  name: string;
  total: number;
  available: number;
  allocated: Record<string, number>; // processId -> amount
}

export interface DeadlockState {
  processes: string[];
  resources: Resource[];
  allocationMatrix: number[][];
  maxMatrix: number[][];
  needMatrix: number[][];
  safeSequence: string[] | null;
  isDeadlocked: boolean;
}

// --- UI Types ---
export type ModuleId =
  | 'dashboard'
  | 'process-lifecycle'
  | 'cpu-scheduling'
  | 'synchronization'
  | 'deadlock'
  | 'memory'
  | 'paging'
  | 'page-replacement'
  | 'filesystem'
  | 'disk-scheduling';

export interface NavItem {
  id: ModuleId;
  label: string;
  icon: string;
  description: string;
  color: string;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  type: 'info' | 'success' | 'warning' | 'error';
  module: string;
  message: string;
}
