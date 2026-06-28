/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: { DEFAULT: '#0f1117', 1: '#161b27', 2: '#1c2333', 3: '#242d3f' },
        border: { DEFAULT: '#2a3347', subtle: '#1f2a3c' },
        accent: { blue: '#3b82f6', purple: '#8b5cf6', teal: '#14b8a6', green: '#10b981' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], mono: ['JetBrains Mono', 'Fira Code', 'monospace'] },
      animation: { 'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite' },
    },
  },
  plugins: [],
};
