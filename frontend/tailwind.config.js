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
        // High-quality slate/navy palette for dark theme
        brand: {
          bg: {
            dark: '#0f172a',      // Slate 900
            cardDark: '#1e293b',  // Slate 800
            light: '#f8fafc',     // Slate 50
            cardLight: '#ffffff'  // Pure White
          },
          border: {
            dark: '#334155',      // Slate 700
            light: '#e2e8f0'      // Slate 200
          },
          text: {
            primaryDark: '#f8fafc',
            secondaryDark: '#94a3b8',
            primaryLight: '#0f172a',
            secondaryLight: '#64748b'
          }
        },
        // Semantic coloring
        state: {
          pass: '#10b981',       // Green
          warning: '#f59e0b',    // Amber
          fail: '#ef4444',       // Red
          info: '#3b82f6',       // Blue
          purple: '#8b5cf6'      // Purple (AI/Automation)
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
