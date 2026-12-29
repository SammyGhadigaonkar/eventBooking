/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#1e1e2f',
        card: '#27293d',
        neon: {
          pink: '#e14eca',
          blue: '#1d8cf8',
          teal: '#00f2c3',
          amber: '#ff8d72',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
