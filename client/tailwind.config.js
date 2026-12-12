/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#F4F6FB',
          dark: '#0B1020',
        },
        panel: {
          DEFAULT: '#FFFFFF',
          dark: '#151B2E',
        },
        ink: {
          DEFAULT: '#0B1020',
          muted: '#3D4663',
          dark: '#F4F6FB',
          'muted-dark': '#B7C0D4',
        },
        accent: {
          violet: '#7C5CFF',
          blue: '#3BA7FF',
        },
        primary: {
          50:  '#F4F0FF',
          100: '#E7DEFF',
          200: '#D0C2FF',
          300: '#B199FF',
          400: '#9578FF',
          500: '#7C5CFF',
          600: '#6846F0',
          700: '#5534D4',
          800: '#4328A8',
          900: '#2E1C78',
          950: '#1A1048',
        },
        gold: {
          50: '#FBF6EA',
          100: '#F6E8C8',
          200: '#F0D79A',
          300: '#ECC87A',
          400: '#E8B85C',
          500: '#C9922E',
          600: '#A67422',
          700: '#85581C',
          800: '#6C471C',
          900: '#5A3B1B',
        },
        slate: {
          950: '#0B1020',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'glass-light': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      },
      backgroundImage: {
        'mesh-gradient': "radial-gradient(at 0% 0%, hsla(253,16%,7%,1) 0, transparent 50%), radial-gradient(at 50% 0%, hsla(225,39%,30%,1) 0, transparent 50%), radial-gradient(at 100% 0%, hsla(339,49%,30%,1) 0, transparent 50%)",
      }
    },
  },
  plugins: [],
}
