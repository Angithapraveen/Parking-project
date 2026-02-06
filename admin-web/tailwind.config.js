/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#6545e5',
          600: '#7c5ef0',
          700: '#5b3dd4',
          800: '#4c2fb8',
          900: '#3d2593',
        },
        theme: {
          primary: '#6545e5',
          'primary-hover': '#7c5ef0',
          'primary-text': '#ffffff',
        },
      },
    },
  },
  plugins: [],
}
