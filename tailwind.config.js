/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        urgency: {
          high: '#EF4444',
          medium: '#F59E0B',
          low: '#22C55E',
        }
      }
    },
  },
  plugins: [],
}
