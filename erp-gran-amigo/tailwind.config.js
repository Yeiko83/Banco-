/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        shell: { DEFAULT: '#1d2d3e', light: '#2c3e50' },
        marca: { 50: '#eef6fd', 100: '#d6e9fa', 200: '#a9d0f4', 500: '#0a6ed1', 600: '#0858a8', 700: '#064582' },
        calido: { 50: '#fff7ed', 100: '#ffedd5', 500: '#e9730c', 600: '#c25d07' },
        lienzo: '#f5f6f7',
      },
      fontFamily: { sans: ['"72"', 'Inter', 'Segoe UI', 'system-ui', 'sans-serif'] },
      boxShadow: { tarjeta: '0 0 0 1px rgba(0,0,0,.04), 0 2px 6px rgba(0,0,0,.06)' },
    },
  },
  plugins: [],
}
