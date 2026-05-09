/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'brand-cream': {
          light: '#fdf5e8',
          base:  '#f7e7c8',
          mid:   '#c9a75e',
          dark:  '#7d5f1a',
          darker:'#5d4410',
        },
        'brand-green': {
          light:  '#edf4ef',
          base:   '#4f7c64',
          dark:   '#3a5c49',
          darker: '#2c4438',
        },
        'brand-tan': {
          light:  '#faf2e8',
          base:   '#d99f6f',
          dark:   '#9a6630',
          darker: '#7d5228',
        },
      },
    },
  },
  plugins: [],
}
