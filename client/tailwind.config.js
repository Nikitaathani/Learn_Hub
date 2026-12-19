/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F7F3EE',
        sand: '#DCD1C7',
        wood: '#917E71',
        bark: '#685C54',
        ink: '#2B2623',
        surface: '#FFFFFF',
        'surface-alt': '#DCD1C7',
        dusty: { DEFAULT: '#616F84', dark: '#4F5B6D' }
      },
      borderRadius: { card: '12px' },
      boxShadow: {
        card: '0 1px 2px rgba(43,38,35,.06), 0 8px 24px rgba(43,38,35,.08)',
        lift: '0 2px 4px rgba(43,38,35,.08), 0 16px 40px rgba(43,38,35,.18)'
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'Arial', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', '"Times New Roman"', 'serif']
      }
    }
  },
  plugins: []
};
