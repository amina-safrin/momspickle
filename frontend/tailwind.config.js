/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF5EC',
        beige: '#F1E6D4',
        sage: {
          DEFAULT: '#4F6D4A',
          dark: '#385034',
          light: '#E6EFE3',
        },
        terracotta: {
          DEFAULT: '#C45B2D',
          dark: '#9E421B',
          light: '#FCECE4',
        },
        spice: {
          DEFAULT: '#D97A36',
          light: '#FDF1E3',
        },
        espresso: '#2E2017',
        clay: '#6D5443',
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        warm: '0 10px 30px -10px rgba(46, 32, 23, 0.12)',
      },
    },
  },
  plugins: [],
};
