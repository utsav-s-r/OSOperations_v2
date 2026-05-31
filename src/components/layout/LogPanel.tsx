import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGlobalStore } from '@/stores/globalStore';
import { formatTimestamp, cn } from '@/utils';

export const LogPanel: React.FC = () => {
  const { logs, clearLogs } = useGlobalStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs.length]);

  return (
    <div className="flex flex-col h-full bg-panel/80 border-t border-border/50">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border/30 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-green-neon animate-pulse"
            style={{ boxShadow: '0 0 4px #00ff88' }} />
          <span className="font-display text-xs font-bold uppercase tracking-widest text-slate-400">
            Event Log
          </span>
          <span className="font-mono text-xs text-slate-600 bg-surface/60 px-1.5 py-0.5 rounded">
            {logs.length}
          </span>
        </div>
        <button
          onClick={clearLogs}
          className="font-mono text-xs text-slate-600 hover:text-slate-400 transition-colors"
        >
          clear
        </button>
      </div>

      {/* Entries */}
      <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5">
        <AnimatePresence initial={false}>
          {logs.slice(0, 100).map((log) => (
            <motion.div
              key={log.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'flex items-start gap-3 py-1.5 px-2 rounded font-mono text-xs',
                'border border-transparent',
                log.type === 'success' && 'text-green-neon/80 hover:bg-green-neon/5 hover:border-green-neon/20',
                log.type === 'error' && 'text-red-neon/80 hover:bg-red-neon/5 hover:border-red-neon/20',
                log.type === 'warning' && 'text-yellow-neon/80 hover:bg-yellow-neon/5 hover:border-yellow-neon/20',
                log.type === 'info' && 'text-slate-400 hover:bg-surface/40',
              )}
            >
              <span className="text-slate-600 flex-shrink-0 tabular-nums">
                {formatTimestamp(log.timestamp)}
              </span>
              <span
                className={cn(
                  'flex-shrink-0 uppercase text-xs px-1 rounded text-xs',
                  log.type === 'success' && 'text-green-neon/60',
                  log.type === 'error' && 'text-red-neon/60',
                  log.type === 'warning' && 'text-yellow-neon/60',
                  log.type === 'info' && 'text-cyan/60',
                )}
              >
                [{log.module.slice(0, 8)}]
              </span>
              <span className="flex-1 text-slate-300 leading-relaxed">{log.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
