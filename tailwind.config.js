/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Orbitron"', 'monospace'],
        mono: ['"JetBrains Mono"', 'monospace'],
        body: ['"Syne"', 'sans-serif'],
      },
      colors: {
        void: '#030712',
        surface: '#0a0f1e',
        panel: '#0d1526',
        border: '#1a2744',
        cyan: {
          DEFAULT: '#00f5ff',
          dim: '#00c4cc',
          glow: 'rgba(0,245,255,0.15)',
        },
        violet: {
          DEFAULT: '#7c3aed',
          bright: '#a855f7',
          glow: 'rgba(168,85,247,0.15)',
        },
        green: {
          neon: '#00ff88',
          dim: '#00cc6e',
          glow: 'rgba(0,255,136,0.15)',
        },
        orange: {
          neon: '#ff6b35',
          glow: 'rgba(255,107,53,0.15)',
        },
        red: {
          neon: '#ff2d55',
          glow: 'rgba(255,45,85,0.15)',
        },
        yellow: {
          neon: '#ffd60a',
          glow: 'rgba(255,214,10,0.15)',
        },
      },
      backgroundImage: {
        'grid-pattern': `linear-gradient(rgba(0,245,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,255,0.03) 1px, transparent 1px)`,
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
      },
      backgroundSize: {
        grid: '40px 40px',
      },
      boxShadow: {
        'glow-cyan': '0 0 20px rgba(0,245,255,0.3), 0 0 60px rgba(0,245,255,0.1)',
        'glow-violet': '0 0 20px rgba(168,85,247,0.3), 0 0 60px rgba(168,85,247,0.1)',
        'glow-green': '0 0 20px rgba(0,255,136,0.3), 0 0 60px rgba(0,255,136,0.1)',
        'glow-red': '0 0 20px rgba(255,45,85,0.3), 0 0 60px rgba(255,45,85,0.1)',
        'panel': '0 0 0 1px rgba(0,245,255,0.08), 0 4px 24px rgba(0,0,0,0.4)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
        'scan-line': 'scanLine 4s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'border-flow': 'borderFlow 3s linear infinite',
      },
      keyframes: {
        glowPulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        scanLine: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        borderFlow: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
