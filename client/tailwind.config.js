/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Display',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        display: ['Chakra Petch', 'Inter', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'SF Mono', 'Fira Code', 'monospace'],
      },
      colors: {
        accent: {
          DEFAULT: 'rgb(var(--color-accent) / <alpha-value>)',
          soft: 'rgb(var(--color-accent) / 0.14)',
          medium: 'rgb(var(--color-accent) / 0.26)',
        },
        bluelock: {
          cobalt: '#0066FF',
          cyan: '#00E5FF',
          obsidian: '#050814',
          slate: '#0B1224',
        },
        surface: {
          light: '#EEF3FC',
          dark: '#050814',
        },
      },
      boxShadow: {
        soft: '0 4px 20px -4px rgba(0, 50, 140, 0.09), 0 2px 6px -1px rgba(15, 23, 42, 0.05)',
        'soft-lg':
          '0 16px 40px -10px rgba(0, 82, 255, 0.2), 0 6px 16px -4px rgba(15, 23, 42, 0.12)',
        neon: '0 0 24px -4px rgb(var(--color-accent) / 0.48)',
        glass: '0 8px 32px rgba(0, 15, 45, 0.16)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
};
