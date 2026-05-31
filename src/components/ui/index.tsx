import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils';

// ── GlassCard ──────────────────────────────────────────────
interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: 'cyan' | 'violet' | 'green' | 'red' | 'none';
  animated?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children, className, glow = 'none', animated = false, ...props
}) => {
  const glowClass = {
    cyan: 'border-cyan/20 hover:border-cyan/50 hover:shadow-glow-cyan',
    violet: 'border-violet-bright/20 hover:border-violet-bright/50 hover:shadow-glow-violet',
    green: 'border-green-neon/20 hover:border-green-neon/50 hover:shadow-glow-green',
    red: 'border-red-neon/20 hover:border-red-neon/50 hover:shadow-glow-red',
    none: 'border-border/40',
  }[glow];

  const Comp = animated ? motion.div : 'div';
  const motionProps = animated ? {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3 },
  } : {};

  return (
    <Comp
      className={cn(
        'glass-panel transition-all duration-300',
        glowClass,
        className
      )}
      {...motionProps}
      {...(props as any)}
    >
      {children}
    </Comp>
  );
};

// ── SectionHeader ──────────────────────────────────────────
interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  color?: string;
  children?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, subtitle, color = '#00f5ff', children }) => (
  <div className="flex items-center justify-between mb-4">
    <div className="flex items-center gap-3">
      <div className="w-0.5 h-6 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
      <div>
        <h2 className="font-display text-sm font-bold uppercase tracking-widest" style={{ color }}>
          {title}
        </h2>
        {subtitle && <p className="font-mono text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
    {children && <div className="flex items-center gap-2">{children}</div>}
  </div>
);

// ── CyberButton ────────────────────────────────────────────
interface CyberButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'cyan' | 'violet' | 'green' | 'red' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  glow?: boolean;
}

export const CyberButton: React.FC<CyberButtonProps> = ({
  children, className, variant = 'cyan', size = 'md', glow = false, ...props
}) => {
  const variantMap = {
    cyan: 'border-cyan/50 text-cyan bg-cyan/10 hover:bg-cyan/20 hover:border-cyan',
    violet: 'border-violet-bright/50 text-violet-bright bg-violet-bright/10 hover:bg-violet-bright/20 hover:border-violet-bright',
    green: 'border-green-neon/50 text-green-neon bg-green-neon/10 hover:bg-green-neon/20 hover:border-green-neon',
    red: 'border-red-neon/50 text-red-neon bg-red-neon/10 hover:bg-red-neon/20 hover:border-red-neon',
    ghost: 'border-border/50 text-slate-400 bg-transparent hover:bg-surface/80 hover:border-border',
  };

  const sizeMap = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      className={cn(
        'relative font-mono font-medium uppercase tracking-wider',
        'border rounded transition-all duration-200',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        variantMap[variant],
        sizeMap[size],
        glow && variant === 'cyan' && 'shadow-glow-cyan',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

// ── MetricWidget ───────────────────────────────────────────
interface MetricWidgetProps {
  label: string;
  value: string | number;
  color?: string;
  sublabel?: string;
  trend?: 'up' | 'down' | 'stable';
}

export const MetricWidget: React.FC<MetricWidgetProps> = ({
  label, value, color = '#00f5ff', sublabel,
}) => (
  <div className="glass-panel p-3 flex flex-col gap-1">
    <div className="font-mono text-xs text-slate-500 uppercase tracking-widest">{label}</div>
    <div className="font-display text-xl font-bold" style={{ color, textShadow: `0 0 10px ${color}50` }}>
      {value}
    </div>
    {sublabel && <div className="font-mono text-xs text-slate-600">{sublabel}</div>}
  </div>
);

// ── StatusBadge ────────────────────────────────────────────
interface StatusBadgeProps {
  state: 'new' | 'ready' | 'running' | 'waiting' | 'terminated';
  showDot?: boolean;
}

const STATE_CONFIG = {
  new: { color: '#a855f7', label: 'NEW' },
  ready: { color: '#00f5ff', label: 'READY' },
  running: { color: '#00ff88', label: 'RUNNING' },
  waiting: { color: '#ffd60a', label: 'WAITING' },
  terminated: { color: '#475569', label: 'TERMINATED' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ state, showDot = true }) => {
  const cfg = STATE_CONFIG[state];
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-xs font-bold uppercase"
      style={{
        color: cfg.color,
        background: `${cfg.color}18`,
        border: `1px solid ${cfg.color}40`,
      }}
    >
      {showDot && (
        <span
          className="w-1.5 h-1.5 rounded-full animate-pulse"
          style={{ background: cfg.color, boxShadow: `0 0 4px ${cfg.color}` }}
        />
      )}
      {cfg.label}
    </span>
  );
};

// ── NumberInput ────────────────────────────────────────────
interface NumberInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const NumberInput: React.FC<NumberInputProps> = ({ label, className, ...props }) => (
  <div className="flex flex-col gap-1">
    {label && <label className="font-mono text-xs text-slate-500 uppercase tracking-wider">{label}</label>}
    <input
      type="number"
      className={cn(
        'bg-surface border border-border/60 rounded px-3 py-2',
        'font-mono text-sm text-slate-200',
        'focus:outline-none focus:border-cyan/60 focus:shadow-[0_0_8px_rgba(0,245,255,0.2)]',
        'transition-all duration-200',
        className
      )}
      {...props}
    />
  </div>
);

// ── Tooltip ────────────────────────────────────────────────
interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({ content, children }) => (
  <div className="relative group/tooltip inline-block">
    {children}
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded
      bg-panel border border-border/60 font-mono text-xs text-slate-300 whitespace-nowrap
      opacity-0 group-hover/tooltip:opacity-100 pointer-events-none transition-opacity z-50
      shadow-lg">
      {content}
    </div>
  </div>
);

// ── ProgressBar ────────────────────────────────────────────
interface ProgressBarProps {
  value: number; // 0-100
  color?: string;
  height?: string;
  animated?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value, color = '#00f5ff', height = 'h-1.5', animated = true,
}) => (
  <div className={cn('w-full bg-surface/60 rounded-full overflow-hidden', height)}>
    <motion.div
      className="h-full rounded-full"
      style={{ background: color, boxShadow: `0 0 8px ${color}60` }}
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      transition={{ duration: animated ? 0.5 : 0, ease: 'easeOut' }}
    />
  </div>
);

// ── ProcessColorDot ────────────────────────────────────────
export const ProcessColorDot: React.FC<{ color: string; size?: number }> = ({ color, size = 8 }) => (
  <span
    className="inline-block rounded-full flex-shrink-0"
    style={{
      width: size, height: size,
      background: color,
      boxShadow: `0 0 6px ${color}`,
    }}
  />
);

// ── EmptyState ─────────────────────────────────────────────
export const EmptyState: React.FC<{ message: string; icon?: string }> = ({
  message, icon = '◈',
}) => (
  <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-600">
    <span className="text-4xl opacity-30">{icon}</span>
    <p className="font-mono text-xs uppercase tracking-widest">{message}</p>
  </div>
);

// ── Divider ────────────────────────────────────────────────
export const CyberDivider: React.FC<{ color?: string }> = ({ color = '#00f5ff' }) => (
  <div className="flex items-center gap-2 my-3">
    <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, transparent, ${color}30)` }} />
    <span className="font-mono text-xs" style={{ color: `${color}60` }}>◆</span>
    <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, ${color}30, transparent)` }} />
  </div>
);

// ── SpeedControl ───────────────────────────────────────────
interface SpeedControlProps {
  speed: number;
  onChange: (speed: number) => void;
}

export const SpeedControl: React.FC<SpeedControlProps> = ({ speed, onChange }) => {
  const opts = [0.25, 0.5, 1, 2, 5];
  return (
    <div className="flex items-center gap-1 bg-surface/60 border border-border/40 rounded p-1">
      {opts.map((s) => (
        <button
          key={s}
          onClick={() => onChange(s)}
          className={cn(
            'px-2 py-0.5 rounded font-mono text-xs transition-all duration-200',
            speed === s
              ? 'bg-cyan/20 text-cyan border border-cyan/40'
              : 'text-slate-500 hover:text-slate-300'
          )}
        >
          {s === 5 ? '5×' : s === 0.25 ? '¼×' : s === 0.5 ? '½×' : `${s}×`}
        </button>
      ))}
    </div>
  );
};
