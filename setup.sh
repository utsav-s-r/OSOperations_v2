#!/bin/bash
# OS Sim Lab — Quick Setup Script

echo ""
echo "  ██████╗ ███████╗    ███████╗██╗███╗   ███╗    ██╗      █████╗ ██████╗ "
echo " ██╔═══██╗██╔════╝    ██╔════╝██║████╗ ████║    ██║     ██╔══██╗██╔══██╗"
echo " ██║   ██║███████╗    ███████╗██║██╔████╔██║    ██║     ███████║██████╔╝"
echo " ██║   ██║╚════██║    ╚════██║██║██║╚██╔╝██║    ██║     ██╔══██║██╔══██╗"
echo " ╚██████╔╝███████║    ███████║██║██║ ╚═╝ ██║    ███████╗██║  ██║██████╔╝"
echo "  ╚═════╝ ╚══════╝    ╚══════╝╚═╝╚═╝     ╚═╝    ╚══════╝╚═╝  ╚═╝╚═════╝ "
echo ""
echo "  Futuristic OS Simulation Platform"
echo "  ──────────────────────────────────"
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "  ✗ Node.js not found. Please install Node.js 18+ from https://nodejs.org"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "  ✗ Node.js 18+ required (found $(node -v))"
    exit 1
fi

echo "  ✓ Node.js $(node -v)"
echo "  ✓ npm $(npm -v)"
echo ""

echo "  Installing dependencies..."
npm install

echo ""
echo "  ✓ Setup complete!"
echo ""
echo "  ┌─────────────────────────────┐"
echo "  │  npm run dev                │  Start development server"
echo "  │  npm run build              │  Build for production"
echo "  │  npm run preview            │  Preview production build"
echo "  └─────────────────────────────┘"
echo ""
echo "  Open: http://localhost:5173"
echo ""
