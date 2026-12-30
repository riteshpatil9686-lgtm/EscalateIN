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
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        parchment: {
          DEFAULT: '#F7F8F5',
          subtle: '#EFF2EC',
          line: '#E2E7DF',
          strong: '#D4DCD1',
        },
        forest: {
          bg: '#101513',
          card: '#171E1B',
          subtle: '#1E2723',
          line: '#27332E',
          strong: '#34443D',
        },
        ink: {
          DEFAULT: '#1A211E',
          muted: '#526059',
          faint: '#76857D',
          light: '#EFF3F0',
          lightMuted: '#A2B1A9',
        },
        sage: {
          DEFAULT: '#1F5A45',
          hover: '#184736',
          mid: '#2A7258',
          mint: '#5FB390',
          tint: '#E7F1EC',
          darkTint: '#1B3128',
        },
        amberAlert: {
          DEFAULT: '#B45309',
          soft: '#FEF7EC',
          border: '#F2D5A3',
          darkSoft: '#292112',
          darkBorder: '#573F17',
          darkText: '#F5B553',
        },
        crimson: {
          DEFAULT: '#A12A2A',
          soft: '#FDF2F2',
          border: '#F3C7C7',
          darkSoft: '#2A1818',
          darkBorder: '#5C2B2B',
          darkText: '#EA7B7B',
        },
      },
    },
  },
  plugins: [],
};
