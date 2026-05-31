import React from 'react';
import { motion } from 'framer-motion';
import { GlassCard, SectionHeader, CyberButton } from '@/components/ui';
import { useGlobalStore } from '@/stores/globalStore';

interface PlaceholderProps {
  title: string;
  description: string;
  color: string;
  icon: string;
  features: string[];
  part: number;
}

const Placeholder: React.FC<PlaceholderProps> = ({ title, description, color, icon, features, part }) => {
  const { addLog } = useGlobalStore();

  return (
    <div className="h-full overflow-y-auto p-6 flex flex-col items-center justify-center gap-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center max-w-lg"
      >
        <div
          className="text-6xl mb-4 block"
          style={{ color, filter: `drop-shadow(0 0 20px ${color}60)` }}
        >
          {icon}
        </div>
        <div className="font-display text-xl font-bold mb-2" style={{ color }}>
          {title}
        </div>
        <p className="font-body text-sm text-slate-500 mb-4">{description}</p>

        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono mb-6"
          style={{
            background: `${color}15`,
            border: `1px solid ${color}40`,
            color,
          }}
        >
          Coming in Part {part}
        </div>

        <GlassCard className="p-5 text-left">
          <SectionHeader title="Planned Features" color={color} />
          <ul className="space-y-2">
            {features.map((f, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06 }}
                className="flex items-center gap-2 font-mono text-xs text-slate-400"
              >
                <span style={{ color }}>◆</span>
                {f}
              </motion.li>
            ))}
          </ul>
        </GlassCard>
      </motion.div>
    </div>
  );
};

export const Synchronization: React.FC = () => (
  <Placeholder
    title="Synchronization Laboratory"
    description="Visualize race conditions, mutex locks, semaphores, and classic synchronization problems."
    color="#ffd60a"
    icon="⇄"
    part={2}
    features={[
      'Race condition live simulation',
      'Mutex lock/unlock animation',
      'Semaphore counter visualization',
      'Dining Philosophers problem',
      'Readers-Writers problem',
      'Sleeping Barber problem',
      'Peterson\'s algorithm',
      'Critical section animation',
    ]}
  />
);

export const Deadlock: React.FC = () => (
  <Placeholder
    title="Deadlock Detection & Banker's Algorithm"
    description="Interactive resource allocation graphs and safe sequence computation."
    color="#ff2d55"
    icon="⊗"
    part={2}
    features={[
      'Resource Allocation Graph (RAG)',
      'Deadlock cycle detection animation',
      "Banker's Algorithm step-by-step",
      'Safe sequence visualizer',
      'Deadlock prevention demo',
      'Multi-resource simulation',
      'Interactive matrix editor',
    ]}
  />
);

export const MemoryAllocation: React.FC = () => (
  <Placeholder
    title="Memory Allocation Simulator"
    description="Visualize RAM allocation strategies, fragmentation, compaction, and swapping."
    color="#ff6b35"
    icon="▦"
    part={3}
    features={[
      'Animated RAM block visualizer',
      'First Fit / Best Fit / Worst Fit',
      'Internal & external fragmentation',
      'Memory compaction animation',
      'Swap in/out animation',
      'Thrashing visualization',
      'Memory heatmap',
    ]}
  />
);

export const Paging: React.FC = () => (
  <Placeholder
    title="Paging & Virtual Memory"
    description="Interactive address translation, TLB simulation, and multi-level paging."
    color="#38bdf8"
    icon="⊞"
    part={3}
    features={[
      'Virtual → Physical address translation pipeline',
      'TLB hit/miss simulation',
      'Page table visualization',
      'Multi-level paging (2-level)',
      'Inverted page table',
      'Page fault handling animation',
      'Working set visualization',
    ]}
  />
);

export const PageReplacement: React.FC = () => (
  <Placeholder
    title="Page Replacement Algorithms"
    description="Simulate FIFO, LRU, Optimal, LFU, and Clock algorithms with live frame animation."
    color="#fb7185"
    icon="↺"
    part={3}
    features={[
      'FIFO page replacement',
      'LRU (Least Recently Used)',
      'Optimal algorithm',
      'LFU (Least Frequently Used)',
      'Clock algorithm',
      'Frame animation with hit/fault counter',
      'Algorithm comparison chart',
    ]}
  />
);

export const FileSystem: React.FC = () => (
  <Placeholder
    title="File System Explorer"
    description="Interactive file explorer with inode visualization, FAT table, and allocation methods."
    color="#4ade80"
    icon="⊟"
    part={4}
    features={[
      'Interactive directory tree explorer',
      'Inode structure visualization',
      'FAT table viewer',
      'Contiguous / Linked / Indexed allocation',
      'Free space management (bit vector)',
      'File defragmentation animation',
      'File permissions simulator',
    ]}
  />
);

export const DiskScheduling: React.FC = () => (
  <Placeholder
    title="Disk Scheduling Algorithms"
    description="Animated disk head movement with FCFS, SSTF, SCAN, C-SCAN, LOOK, and C-LOOK."
    color="#facc15"
    icon="◎"
    part={4}
    features={[
      'Disk head movement animation on canvas',
      'FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK',
      'Total head movement calculator',
      'Algorithm comparison bar chart',
      'Step-by-step execution',
      'Custom request queue input',
      'Seek time heatmap',
    ]}
  />
);

