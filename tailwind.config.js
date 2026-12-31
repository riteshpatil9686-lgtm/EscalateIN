/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/sidepanel/index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      colors: {
        canvas: {
          DEFAULT: '#F8FAFC',
          dark: '#0B1120',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F1F5F9',
          dark: '#111827',
          darkMuted: '#1E293B',
        },
        hairline: {
          DEFAULT: '#E2E8F0',
          strong: '#CBD5E1',
          dark: '#1E293B',
          darkStrong: '#334155',
        },
        brand: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          tint: '#EFF6FF',
          dark: '#3B82F6',
          darkTint: '#172554',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
