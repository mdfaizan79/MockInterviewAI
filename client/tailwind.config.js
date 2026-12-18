/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    screens: {
      xs: '360px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      '3xl': '1920px',
    },
    extend: {
      colors: {
        canvas: {
          DEFAULT: 'rgb(var(--canvas-rgb) / <alpha-value>)',
          soft: 'rgb(var(--canvas-soft-rgb) / <alpha-value>)',
          dark: '#070A12',
        },
        panel: {
          DEFAULT: 'rgb(var(--panel-rgb) / <alpha-value>)',
          2: 'rgb(var(--panel-2-rgb) / <alpha-value>)',
          dark: '#0E1525',
        },
        ink: {
          DEFAULT: 'rgb(var(--ink-rgb) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted-rgb) / <alpha-value>)',
          dark: 'rgb(var(--ink-rgb) / <alpha-value>)',
          'muted-dark': 'rgb(var(--ink-muted-rgb) / <alpha-value>)',
        },
        accent: {
          violet: 'rgb(var(--violet-rgb) / <alpha-value>)',
          cyan: 'rgb(var(--cyan-rgb) / <alpha-value>)',
          magenta: 'rgb(var(--magenta-rgb) / <alpha-value>)',
          lime: 'rgb(var(--lime-rgb) / <alpha-value>)',
          amber: 'rgb(var(--amber-rgb) / <alpha-value>)',
          rose: 'rgb(var(--rose-rgb) / <alpha-value>)',
          blue: '#3BA7FF',
        },
        primary: {
          50: '#F4F0FF',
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
          950: '#070A12',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      borderRadius: {
        sm: '12px',
        DEFAULT: '16px',
        md: '20px',
        lg: '28px',
        xl: '36px',
      },
      boxShadow: {
        'glass-light': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        glow: '0 18px 50px -18px rgba(124, 92, 255, 0.65)',
        'glow-cyan': '0 18px 50px -18px rgba(34, 211, 238, 0.5)',
        'glow-lime': '0 18px 50px -18px rgba(163, 230, 53, 0.45)',
      },
      backgroundImage: {
        'mesh-gradient': "radial-gradient(at 0% 0%, hsla(253,16%,7%,1) 0, transparent 50%), radial-gradient(at 50% 0%, hsla(225,39%,30%,1) 0, transparent 50%), radial-gradient(at 100% 0%, hsla(339,49%,30%,1) 0, transparent 50%)",
        aurora: 'linear-gradient(115deg, rgba(124,92,255,.28), rgba(34,211,238,.18) 38%, rgba(244,114,182,.18) 68%, rgba(163,230,53,.14))',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.16, 1, 0.3, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      zIndex: {
        nav: '40',
        overlay: '60',
        modal: '70',
        toast: '90',
      },
      keyframes: {
        'soft-pulse': {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'soft-pulse': 'soft-pulse 2.4s ease-in-out infinite',
        'spin-slow': 'spin-slow 18s linear infinite',
      },
    },
  },
  plugins: [],
}
