import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard, SectionHeader, CyberButton, MetricWidget } from '@/components/ui';
import { useGlobalStore } from '@/stores/globalStore';
import { cn, generateId, randomInt } from '@/utils';

type FSTab = 'explorer' | 'inode' | 'allocation' | 'freespace';
type AllocMethod = 'contiguous' | 'linked' | 'indexed';

interface FSFile {
  id: string;
  name: string;
  type: 'file' | 'dir';
  size: number;
  inode: number;
  blocks: number[];
  permissions: string;
  created: number;
  children?: FSFile[];
  expanded?: boolean;
  color?: string;
}

const FILE_COLORS = ['#00f5ff', '#a855f7', '#00ff88', '#ff6b35', '#ffd60a', '#38bdf8'];
const TOTAL_BLOCKS = 32;

const INITIAL_FS: FSFile = {
  id: 'root', name: '/', type: 'dir', size: 0, inode: 0, blocks: [], permissions: 'rwxr-xr-x', created: Date.now(),
  expanded: true,
  children: [
    {
      id: 'bin', name: 'bin', type: 'dir', size: 0, inode: 1, blocks: [], permissions: 'rwxr-xr-x', created: Date.now(),
      children: [
        { id: 'bash', name: 'bash', type: 'file', size: 1.2, inode: 10, blocks: [0, 1, 2], permissions: 'rwxr-xr-x', created: Date.now(), color: '#00ff88' },
        { id: 'ls', name: 'ls', type: 'file', size: 0.3, inode: 11, blocks: [3], permissions: 'rwxr-xr-x', created: Date.now(), color: '#00ff88' },
      ],
    },
    {
      id: 'etc', name: 'etc', type: 'dir', size: 0, inode: 2, blocks: [], permissions: 'rwxr-xr-x', created: Date.now(),
      children: [
        { id: 'passwd', name: 'passwd', type: 'file', size: 0.8, inode: 12, blocks: [4, 5], permissions: 'rw-r--r--', created: Date.now(), color: '#00f5ff' },
        { id: 'hosts', name: 'hosts', type: 'file', size: 0.1, inode: 13, blocks: [6], permissions: 'rw-r--r--', created: Date.now(), color: '#00f5ff' },
      ],
    },
    {
      id: 'home', name: 'home', type: 'dir', size: 0, inode: 3, blocks: [], permissions: 'rwxr-xr-x', created: Date.now(),
      children: [
        {
          id: 'user', name: 'user', type: 'dir', size: 0, inode: 4, blocks: [], permissions: 'rwxr-xr-x', created: Date.now(),
          children: [
            { id: 'readme', name: 'README.md', type: 'file', size: 2.4, inode: 14, blocks: [7, 8, 9, 10], permissions: 'rw-r--r--', created: Date.now(), color: '#ffd60a' },
            { id: 'photo', name: 'photo.jpg', type: 'file', size: 4.8, inode: 15, blocks: [11, 12, 13, 14, 15, 16], permissions: 'rw-r--r--', created: Date.now(), color: '#a855f7' },
          ],
        },
      ],
    },
    {
      id: 'var', name: 'var', type: 'dir', size: 0, inode: 5, blocks: [], permissions: 'rwxr-xr-x', created: Date.now(),
      children: [
        { id: 'log', name: 'syslog', type: 'file', size: 12.6, inode: 16, blocks: [17, 18, 19, 20, 21, 22, 23, 24, 25], permissions: 'rw-r--r--', created: Date.now(), color: '#ff6b35' },
      ],
    },
  ],
};

function flattenFiles(node: FSFile, files: FSFile[] = []): FSFile[] {
  if (node.type === 'file') files.push(node);
  node.children?.forEach(c => flattenFiles(c, files));
  return files;
}

export const FileSystem: React.FC = () => {
  const [tab, setTab] = useState<FSTab>('explorer');
  const [fs, setFs] = useState<FSFile>(INITIAL_FS);
  const [selectedFile, setSelectedFile] = useState<FSFile | null>(null);
  const [allocMethod, setAllocMethod] = useState<AllocMethod>('contiguous');
  const { addLog } = useGlobalStore();

  const allFiles = flattenFiles(fs);
  const usedBlocks = new Set(allFiles.flatMap(f => f.blocks));
  const freeBlocks = TOTAL_BLOCKS - usedBlocks.size;

  const toggleExpand = (id: string) => {
    const toggle = (node: FSFile): FSFile => ({
      ...node,
      expanded: node.id === id ? !node.expanded : node.expanded,
      children: node.children?.map(toggle),
    });
    setFs(toggle);
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      <div className="flex items-center justify-between">
        <SectionHeader title="File System Explorer" subtitle="inode, allocation, free space" color="#4ade80" />
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricWidget label="Files" value={allFiles.length} color="#4ade80" />
        <MetricWidget label="Used Blocks" value={usedBlocks.size} color="#ff6b35" />
        <MetricWidget label="Free Blocks" value={freeBlocks} color="#00ff88" />
        <MetricWidget label="Total Blocks" value={TOTAL_BLOCKS} color="#00f5ff" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-surface/40 p-1 rounded-lg border border-border/40">
        {([
          { id: 'explorer', label: '⊟ Explorer' },
          { id: 'inode', label: '▦ Inode Table' },
          { id: 'allocation', label: '⊞ Allocation' },
          { id: 'freespace', label: '◎ Free Space' },
        ] as { id: FSTab; label: string }[]).map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={cn('px-3 py-1.5 rounded font-mono text-xs font-medium transition-all',
              tab === t.id ? 'bg-panel text-green-neon border border-green-neon/40' : 'text-slate-500 hover:text-slate-300')}>
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {tab === 'explorer' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <GlassCard className="p-4">
                <SectionHeader title="Directory Tree" color="#4ade80" />
                <div className="font-mono text-xs space-y-0.5 max-h-96 overflow-y-auto">
                  <FileNode node={fs} depth={0} onSelect={setSelectedFile} selected={selectedFile} onToggle={toggleExpand} />
                </div>
              </GlassCard>
              <GlassCard className="p-4">
                <SectionHeader title="File Properties" color="#4ade80" />
                {selectedFile ? (
                  <div className="space-y-2 font-mono text-xs">
                    {[
                      { label: 'Name', value: selectedFile.name, color: '#4ade80' },
                      { label: 'Inode', value: selectedFile.inode, color: '#00f5ff' },
                      { label: 'Size', value: `${selectedFile.size} KB`, color: '#ffd60a' },
                      { label: 'Permissions', value: selectedFile.permissions, color: '#a855f7' },
                      { label: 'Blocks', value: selectedFile.blocks.join(', ') || '—', color: '#ff6b35' },
                      { label: 'Block Count', value: selectedFile.blocks.length, color: '#00ff88' },
                    ].map(row => (
                      <div key={row.label} className="flex justify-between py-1 border-b border-border/20">
                        <span className="text-slate-500">{row.label}</span>
                        <span style={{ color: row.color }}>{row.value}</span>
                      </div>
                    ))}
                    {/* Block map */}
                    <div className="mt-3">
                      <div className="text-slate-500 mb-2">Block Map</div>
                      <div className="flex flex-wrap gap-1">
                        {Array.from({ length: TOTAL_BLOCKS }, (_, i) => (
                          <div key={i} className="w-6 h-6 rounded flex items-center justify-center border text-xs"
                            style={{
                              background: selectedFile.blocks.includes(i)
                                ? `${selectedFile.color || '#4ade80'}30`
                                : usedBlocks.has(i) ? 'rgba(100,116,139,0.2)' : 'transparent',
                              borderColor: selectedFile.blocks.includes(i)
                                ? selectedFile.color || '#4ade80'
                                : usedBlocks.has(i) ? '#334155' : '#1e293b',
                              color: selectedFile.blocks.includes(i) ? selectedFile.color : '#475569',
                              fontSize: '9px',
                            }}>
                            {i}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-32 text-slate-700 font-mono text-xs">
                    Select a file to inspect
                  </div>
                )}
              </GlassCard>
            </div>
          )}

          {tab === 'inode' && (
            <GlassCard className="p-4">
              <SectionHeader title="Inode Table" color="#4ade80" />
              <div className="overflow-x-auto">
                <table className="w-full font-mono text-xs">
                  <thead>
                    <tr className="text-slate-500 border-b border-border/30">
                      {['Inode', 'Name', 'Type', 'Size', 'Permissions', 'Blocks', 'Block Count'].map(h => (
                        <th key={h} className="text-left pb-2 pr-4">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allFiles.map(f => (
                      <tr key={f.id} className="border-b border-border/10 hover:bg-surface/30 cursor-pointer"
                        onClick={() => { setSelectedFile(f); setTab('explorer'); }}>
                        <td className="py-1.5 pr-4 text-cyan font-bold">{f.inode}</td>
                        <td className="py-1.5 pr-4 text-slate-300">{f.name}</td>
                        <td className="py-1.5 pr-4" style={{ color: f.type === 'dir' ? '#a855f7' : '#4ade80' }}>
                          {f.type}
                        </td>
                        <td className="py-1.5 pr-4 text-yellow-neon">{f.size} KB</td>
                        <td className="py-1.5 pr-4 text-slate-400">{f.permissions}</td>
                        <td className="py-1.5 pr-4 text-slate-500">[{f.blocks.slice(0, 4).join(',')}
                          {f.blocks.length > 4 ? '…' : ''}]</td>
                        <td className="py-1.5 pr-4 text-green-neon">{f.blocks.length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}

          {tab === 'allocation' && <AllocationVisualizer allFiles={allFiles} method={allocMethod} setMethod={setAllocMethod} usedBlocks={usedBlocks} />}
          {tab === 'freespace' && <FreeSpaceVisualizer usedBlocks={usedBlocks} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

// ── File Node (tree) ───────────────────────────────────────
const FileNode: React.FC<{
  node: FSFile; depth: number;
  onSelect: (f: FSFile) => void;
  selected: FSFile | null;
  onToggle: (id: string) => void;
}> = ({ node, depth, onSelect, selected, onToggle }) => {
  const isSelected = selected?.id === node.id;
  const indent = depth * 16;

  return (
    <>
      <div
        onClick={() => { node.type === 'dir' ? onToggle(node.id) : onSelect(node); }}
        className={cn(
          'flex items-center gap-1.5 py-1 px-2 rounded cursor-pointer transition-all',
          isSelected ? 'bg-green-neon/10 border border-green-neon/30' : 'hover:bg-surface/40 border border-transparent'
        )}
        style={{ paddingLeft: indent + 8 }}
      >
        <span className={cn('text-sm', node.type === 'dir' ? 'text-yellow-neon' : '')}
          style={{ color: node.type === 'file' ? node.color || '#4ade80' : '#ffd60a' }}>
          {node.type === 'dir' ? (node.expanded ? '📂' : '📁') : '📄'}
        </span>
        <span className={cn('font-mono text-xs', node.type === 'dir' ? 'text-yellow-neon font-bold' : 'text-slate-300')}>
          {node.name}
        </span>
        {node.type === 'file' && (
          <span className="font-mono text-xs text-slate-600 ml-auto">{node.size} KB</span>
        )}
      </div>
      <AnimatePresence>
        {node.expanded && node.children?.map(child => (
          <motion.div key={child.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}>
            <FileNode node={child} depth={depth + 1} onSelect={onSelect} selected={selected} onToggle={onToggle} />
          </motion.div>
        ))}
      </AnimatePresence>
    </>
  );
};

// ── Allocation Visualizer ──────────────────────────────────
const AllocationVisualizer: React.FC<{
  allFiles: FSFile[];
  method: AllocMethod;
  setMethod: (m: AllocMethod) => void;
  usedBlocks: Set<number>;
}> = ({ allFiles, method, setMethod, usedBlocks }) => (
  <div className="space-y-4">
    <GlassCard className="p-4">
      <SectionHeader title="Allocation Method" color="#4ade80" />
      <div className="flex gap-2 mb-4">
        {(['contiguous', 'linked', 'indexed'] as AllocMethod[]).map(m => (
          <button key={m} onClick={() => setMethod(m)}
            className={cn('px-3 py-1.5 rounded font-mono text-xs font-bold uppercase border transition-all',
              method === m ? 'bg-green-neon/20 border-green-neon/50 text-green-neon' : 'border-border/40 text-slate-500 hover:text-slate-300')}>
            {m}
          </button>
        ))}
      </div>

      {/* Disk block grid */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {Array.from({ length: TOTAL_BLOCKS }, (_, i) => {
          const owner = allFiles.find(f => f.blocks.includes(i));
          return (
            <div key={i} className="w-12 h-12 rounded border flex flex-col items-center justify-center text-xs transition-all"
              style={{
                background: owner ? `${owner.color || '#4ade80'}20` : 'rgba(13,21,38,0.4)',
                borderColor: owner ? `${owner.color || '#4ade80'}60` : '#1e293b',
                boxShadow: owner ? `0 0 6px ${owner.color || '#4ade80'}20` : 'none',
              }}>
              <span className="font-mono font-bold" style={{ color: owner ? owner.color : '#334155', fontSize: '11px' }}>{i}</span>
              {owner && <span className="font-mono text-slate-600" style={{ fontSize: '8px' }}>{owner.name.slice(0, 4)}</span>}
            </div>
          );
        })}
      </div>

      {/* Method explanation */}
      <div className="p-3 rounded bg-surface/60 border border-border/40 font-mono text-xs text-slate-400">
        {method === 'contiguous' && '📌 Contiguous: Each file occupies consecutive blocks. Fast access, but causes external fragmentation.'}
        {method === 'linked' && '🔗 Linked: Each block contains a pointer to the next. No fragmentation, but slow random access.'}
        {method === 'indexed' && '📇 Indexed: An index block stores all block pointers. Supports direct access without fragmentation.'}
      </div>
    </GlassCard>
  </div>
);

// ── Free Space Management ──────────────────────────────────
const FreeSpaceVisualizer: React.FC<{ usedBlocks: Set<number> }> = ({ usedBlocks }) => {
  const bitVector = Array.from({ length: TOTAL_BLOCKS }, (_, i) => !usedBlocks.has(i) ? 1 : 0);
  const freeList = Array.from({ length: TOTAL_BLOCKS }, (_, i) => i).filter(i => !usedBlocks.has(i));

  return (
    <div className="space-y-4">
      <GlassCard className="p-4">
        <SectionHeader title="Bit Vector" subtitle="1 = free, 0 = used" color="#4ade80" />
        <div className="flex flex-wrap gap-1.5 mb-3">
          {bitVector.map((bit, i) => (
            <div key={i} className="w-10 h-10 rounded flex flex-col items-center justify-center border text-xs transition-all"
              style={{
                background: bit ? 'rgba(0,255,136,0.1)' : 'rgba(255,45,85,0.1)',
                borderColor: bit ? 'rgba(0,255,136,0.4)' : 'rgba(255,45,85,0.3)',
              }}>
              <span className="font-mono font-bold" style={{ color: bit ? '#00ff88' : '#ff2d55', fontSize: '11px' }}>{bit}</span>
              <span className="font-mono text-slate-600" style={{ fontSize: '8px' }}>{i}</span>
            </div>
          ))}
        </div>
        <div className="font-mono text-xs text-slate-500">
          Bit vector: [{bitVector.join(', ')}]
        </div>
      </GlassCard>

      <GlassCard className="p-4">
        <SectionHeader title="Free Block List" color="#4ade80" />
        <div className="flex flex-wrap gap-2">
          {freeList.map((block, i) => (
            <React.Fragment key={block}>
              <span className="px-2 py-1 rounded bg-green-neon/10 border border-green-neon/30 font-mono text-xs text-green-neon">
                {block}
              </span>
              {i < freeList.length - 1 && <span className="font-mono text-xs text-slate-600 self-center">→</span>}
            </React.Fragment>
          ))}
        </div>
        <div className="mt-3 font-mono text-xs text-slate-500">
          {freeList.length} free blocks available ({((freeList.length / TOTAL_BLOCKS) * 100).toFixed(1)}% free)
        </div>
      </GlassCard>
    </div>
  );
};
