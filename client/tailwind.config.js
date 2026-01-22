/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'sonic-bg': '#1e1e1e',
        'sonic-panel': '#252526',
        'sonic-border': '#3c3c3c',
        'sonic-accent': '#ff6b9d',
        'sonic-success': '#4ec9b0',
        'sonic-warning': '#dcdcaa',
      },
    },
  },
  plugins: [],
};
