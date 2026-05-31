# OS Sim Lab — Futuristic OS Simulation Platform

A massive, fully-interactive Operating System Simulation and Visualization Platform built with **React 18**, **TypeScript**, **Vite**, **TailwindCSS**, **Framer Motion**, and **Zustand**.

---

## ✦ Features

### 10 Complete Simulation Modules

| # | Module | Algorithms / Features |
|---|--------|----------------------|
| 1 | **Dashboard** | Live metrics, module overview, system stats |
| 2 | **Process Lifecycle** | State machine (New→Ready→Running→Waiting→Terminated), PCB Inspector, context switch |
| 3 | **CPU Scheduling** | FCFS, SJF, SRTF, Round Robin, Priority, MLQ — Animated Gantt chart, metrics |
| 4 | **Synchronization** | Race condition, Mutex, Semaphore, Dining Philosophers, Readers-Writers |
| 5 | **Deadlock** | Banker's Algorithm, safe sequence, RAG (Resource Allocation Graph) |
| 6 | **Memory Allocation** | First/Best/Worst/Next Fit, fragmentation, compaction animation |
| 7 | **Paging & VM** | Address translation pipeline, TLB hit/miss, page table, page fault |
| 8 | **Page Replacement** | FIFO, LRU, Optimal, LFU, Clock — Frame animation, algorithm comparison |
| 9 | **File System** | Directory explorer, inode table, contiguous/linked/indexed allocation, free space |
| 10 | **Disk Scheduling** | FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK — Canvas animation, comparison |
| 11 | **Docker Lab** | Interactive terminal, container lifecycle, image layers, network topology |

---

## ✦ Tech Stack

- **React 18** + **TypeScript**
- **Vite** (blazing fast dev server)
- **TailwindCSS** (cyberpunk design system)
- **Framer Motion** (animations)
- **Zustand** (state management)
- **Canvas API** (disk scheduling animation)
- **SVG** (topology graphs, state diagrams)
- **react-resizable-panels** (resizable log panel)

---

## ✦ Setup

### Automated Setup (Recommended)
You can automatically start the project without worrying about environment differences using the universal runner script. This handles Node/npm issues, peer dependencies, and can optionally run the project in Docker:

```bash
./run.sh
```

### Manual Setup
If you prefer to run it manually:

```bash
# 1. Navigate into project
cd os-sim

# 2. Install dependencies
npm install

# 3. Start dev server
npm run dev

# 4. Open in browser
# http://localhost:5173
```

---

## ✦ Project Structure

```
src/
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx         # Collapsible nav sidebar
│   │   ├── Navbar.tsx          # Top bar with live metrics
│   │   └── LogPanel.tsx        # Bottom event log panel
│   └── ui/
│       └── index.tsx           # GlassCard, CyberButton, MetricWidget, etc.
├── features/
│   ├── dashboard/              # System overview
│   ├── process-lifecycle/      # Process state machine + PCB
│   ├── cpu-scheduling/         # Gantt chart + 6 algorithms
│   ├── synchronization/        # Race, mutex, semaphore, dining, readers-writers
│   ├── deadlock/               # Banker's algorithm + RAG
│   ├── memory/                 # RAM allocator
│   ├── paging/                 # Address translation
│   ├── page-replacement/       # Frame simulation
│   ├── filesystem/             # File explorer + inode
│   ├── disk-scheduling/        # Canvas disk head animation
│   └── docker/                 # Terminal + containers + network
├── stores/
│   ├── globalStore.ts          # Simulation clock, event log, UI state
│   ├── processStore.ts         # Process lifecycle state
│   └── schedulingStore.ts      # CPU scheduling state + algorithms
├── types/
│   └── index.ts                # All TypeScript interfaces
├── constants/
│   └── index.ts                # Nav items, colors, defaults
├── utils/
│   └── index.ts                # cn(), createProcess(), randomizers
├── App.tsx                     # Root layout with panel system
├── main.tsx                    # Entry point
└── index.css                   # Global cyberpunk styles
```

---

## ✦ Design System

The platform uses a consistent **dark cyberpunk** theme:

| Token | Value | Use |
|-------|-------|-----|
| `--void` | `#030712` | Page background |
| `--surface` | `#0a0f1e` | Card backgrounds |
| `--panel` | `#0d1526` | Panel surfaces |
| `--cyan` | `#00f5ff` | Primary accent |
| `--violet` | `#a855f7` | Secondary accent |
| `--green-neon` | `#00ff88` | Success / running |
| `--red-neon` | `#ff2d55` | Error / fault |
| `--yellow-neon` | `#ffd60a` | Warning / waiting |

---

## ✦ Extending the Platform

Each module is self-contained. To add a new module:

1. Create `src/features/my-module/MyModule.tsx`
2. Add the `ModuleId` to `src/types/index.ts`
3. Add the nav item to `src/constants/index.ts`
4. Import and register in `src/App.tsx`

---

## ✦ Build for Production

```bash
npm run build
npm run preview
```
