import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { motion, useReducedMotion } from 'framer-motion'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const reduce = useReducedMotion()

  return (
    <motion.button
      whileTap={reduce ? undefined : { scale: 0.94, y: 1 }}
      whileHover={reduce ? undefined : { y: -1 }}
      onClick={toggleTheme}
      className="relative p-2.5 rounded-xl bg-white/80 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-white/10 shadow-[0_6px_16px_-12px_rgba(15,23,42,.4),inset_0_1px_0_rgba(255,255,255,.7)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,.08)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      aria-label="Toggle theme"
      title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
    >
      {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
    </motion.button>
  )
}
