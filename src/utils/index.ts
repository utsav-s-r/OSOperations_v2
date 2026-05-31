import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { PROCESS_COLORS } from '@/constants';
import type { Process, ProcessRegisters } from '@/types';

// ── Tailwind className merger ──────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── ID generation ──────────────────────────────────────────
let _counter = 0;
export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now()}-${++_counter}`;
}

// ── Color helpers ──────────────────────────────────────────
export function getProcessColor(index: number): string {
  return PROCESS_COLORS[index % PROCESS_COLORS.length];
}

export function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ── Number formatting ──────────────────────────────────────
export function formatMs(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ── Process factory ────────────────────────────────────────
export function createProcess(
  pid: number,
  name: string,
  arrivalTime: number,
  burstTime: number,
  priority: number,
  colorIndex: number
): Process {
  return {
    id: generateId('proc'),
    pid,
    name,
    state: 'new',
    color: getProcessColor(colorIndex),
    arrivalTime,
    burstTime,
    remainingTime: burstTime,
    priority,
    memorySize: Math.floor(Math.random() * 128) + 32,
    waitingTime: 0,
    turnaroundTime: 0,
    responseTime: -1,
    startTime: null,
    finishTime: null,
    ioRequests: [],
    registers: generateRandomRegisters(),
    programCounter: Math.floor(Math.random() * 0xffff),
  };
}

export function generateRandomRegisters(): ProcessRegisters {
  const rand = () => Math.floor(Math.random() * 0xffff);
  return { ax: rand(), bx: rand(), cx: rand(), dx: rand(), sp: rand(), pc: rand() };
}

// ── Random data generators ─────────────────────────────────
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateRandomProcesses(count = 5) {
  return Array.from({ length: count }, (_, i) => ({
    name: `P${i + 1}`,
    arrivalTime: randomInt(0, count * 2),
    burstTime: randomInt(1, 12),
    priority: randomInt(1, 5),
  }));
}

export function generateReferenceString(length = 20, maxPage = 9): number[] {
  return Array.from({ length }, () => randomInt(0, maxPage));
}

export function generateDiskQueue(count = 8, maxCylinder = 199): number[] {
  const arr = Array.from({ length: count }, () => randomInt(0, maxCylinder));
  return [...new Set(arr)]; // deduplicate
}

// ── Time utilities ─────────────────────────────────────────
export function formatTimestamp(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// ── Array utilities ────────────────────────────────────────
export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function groupBy<T>(arr: T[], key: keyof T): Record<string, T[]> {
  return arr.reduce((acc, item) => {
    const k = String(item[key]);
    if (!acc[k]) acc[k] = [];
    acc[k].push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

// ── Screenshot export ──────────────────────────────────────
export async function exportScreenshot(elementId?: string): Promise<void> {
  const target = elementId
    ? document.getElementById(elementId)
    : document.getElementById('root');
  if (!target) return;

  try {
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(target, {
      backgroundColor: '#030712',
      scale: 2,
    });
    const link = document.createElement('a');
    link.download = `os-sim-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
  } catch (e) {
    console.error('Screenshot failed:', e);
  }
}
