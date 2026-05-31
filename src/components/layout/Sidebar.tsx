import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NAV_ITEMS } from '@/constants';
import { useGlobalStore } from '@/stores/globalStore';
import { cn } from '@/utils';
import type { ModuleId } from '@/types';

export const Sidebar: React.FC = () => {
  const { activeModule, setActiveModule, sidebarCollapsed, toggleSidebar } = useGlobalStore();

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 56 : 220 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className="relative flex flex-col bg-panel/90 border-r border-border/50 overflow-hidden flex-shrink-0"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-border/30">
        <div className="w-7 h-7 rounded flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #00f5ff22, #a855f722)', border: '1px solid #00f5ff40' }}>
          <span className="text-cyan text-xs font-display font-bold">OS</span>
        </div>
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="font-display text-xs font-bold text-cyan tracking-widest whitespace-nowrap">
                OS SIM LAB
              </div>
              <div className="font-mono text-xs text-slate-600 whitespace-nowrap">v1.0.0</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5 px-2">
        {NAV_ITEMS.map((item) => (
          <NavItem
            key={item.id}
            item={item}
            active={activeModule === item.id}
            collapsed={sidebarCollapsed}
            onClick={() => setActiveModule(item.id as ModuleId)}
          />
        ))}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={toggleSidebar}
        className="flex items-center justify-center h-10 border-t border-border/30 text-slate-500 hover:text-cyan transition-colors"
      >
        <motion.span
          animate={{ rotate: sidebarCollapsed ? 0 : 180 }}
          transition={{ duration: 0.3 }}
          className="font-mono text-xs"
        >
          ›
        </motion.span>
      </button>

      {/* Scan line overlay */}
      <div className="pointer-events-none absolute inset-0 scan-overlay opacity-30" />
    </motion.aside>
  );
};

interface NavItemProps {
  item: typeof NAV_ITEMS[0];
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ item, active, collapsed, onClick }) => (
  <button
    onClick={onClick}
    title={collapsed ? item.label : undefined}
    className={cn(
      'relative w-full flex items-center gap-3 px-2 py-2 rounded-lg transition-all duration-200',
      'group/nav',
      active
        ? 'bg-surface/80'
        : 'hover:bg-surface/40'
    )}
  >
    {/* Active indicator */}
    {active && (
      <motion.div
        layoutId="activeNav"
        className="absolute left-0 top-1 bottom-1 w-0.5 rounded-r-full"
        style={{ background: item.color, boxShadow: `0 0 8px ${item.color}` }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      />
    )}

    {/* Icon */}
    <span
      className={cn(
        'text-base w-5 h-5 flex items-center justify-center flex-shrink-0 transition-all duration-200 ml-0.5',
        active ? 'opacity-100' : 'opacity-50 group-hover/nav:opacity-80'
      )}
      style={active ? { color: item.color, filter: `drop-shadow(0 0 4px ${item.color})` } : { color: '#94a3b8' }}
    >
      {item.icon}
    </span>

    {/* Label */}
    <AnimatePresence>
      {!collapsed && (
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -8 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden text-left"
        >
          <div
            className={cn(
              'font-mono text-xs font-medium whitespace-nowrap transition-colors',
              active ? 'text-slate-200' : 'text-slate-500 group-hover/nav:text-slate-300'
            )}
          >
            {item.label}
          </div>
          {active && (
            <div className="font-mono text-xs whitespace-nowrap truncate" style={{ color: `${item.color}80` }}>
              {item.description}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  </button>
);
