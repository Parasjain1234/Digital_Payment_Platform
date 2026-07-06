import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: {
          light: '#f8fafc',
          dark: '#0b0f19',
        },
        primary: {
          DEFAULT: '#8b5cf6', // violet-500
          light: '#a78bfa',
          dark: '#7c3aed',
        },
        secondary: {
          DEFAULT: '#6366f1', // indigo-500
          light: '#818cf8',
          dark: '#4f46e5',
        },
        accent: {
          DEFAULT: '#ec4899', // pink-500
          light: '#f472b6',
          dark: '#db2777',
        },
        success: '#10b981', // emerald-500
        warning: '#f59e0b', // amber-500
        danger: '#ef4444', // red-500
        card: {
          light: '#ffffff',
          dark: '#111827', // slate-900
        },
        border: {
          light: '#e2e8f0',
          dark: '#1f2937',
        }
      },
      backgroundImage: {
        'purple-gradient': 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
        'dark-gradient': 'linear-gradient(180deg, #0f172a 0%, #020617 100%)',
        'card-gradient': 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-slow': 'bounce 2s infinite',
      },
    },
  },
  plugins: [],
};

export default config;
