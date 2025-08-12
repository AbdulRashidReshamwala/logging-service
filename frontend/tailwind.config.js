/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        grafana: {
          dark: '#0b0c0e',
          darker: '#111217',
          panel: '#181b1f',
          border: '#2c3235',
          text: '#d9d9d9',
          'text-secondary': '#9fa7b3',
          accent: '#6e9fff',
          success: '#73bf69',
          warning: '#ff9830',
          error: '#e02f44',
          info: '#58a6ff',
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'grafana': '0 2px 8px rgba(0, 0, 0, 0.3)',
        'grafana-lg': '0 4px 16px rgba(0, 0, 0, 0.4)',
      }
    },
  },
  plugins: [],
}