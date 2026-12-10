/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#047857',
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#047857',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
        sidebar: {
          DEFAULT: '#18181B',
          hover: '#27272A',
          border: '#27272A',
          text: '#D4D4D8',
        },
        canvas: '#F7F8F5',
        ink: {
          DEFAULT: '#27272A',
          secondary: '#71717A',
        },
        line: '#E4E4E7',
        status: {
          success: '#15803D',
          warning: '#B45309',
          error: '#DC2626',
        },
      },
      boxShadow: {
        'card': '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        'card-hover': '0 2px 6px 0 rgba(0, 0, 0, 0.06)',
      },
    },
  },
  plugins: [],
}
