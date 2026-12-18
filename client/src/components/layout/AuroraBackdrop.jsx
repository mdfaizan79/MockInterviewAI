import { motion, useReducedMotion } from 'framer-motion'
import { useDeviceCapabilities } from '../../hooks/useDeviceCapabilities'

export default function AuroraBackdrop({ className = '', variant = 'violet' }) {
  const reduce = useReducedMotion()
  const { lowPower } = useDeviceCapabilities()
  const animate = !reduce && !lowPower
  const palette = {
    violet: ['rgba(124,92,255,.28)', 'rgba(34,211,238,.16)', 'rgba(244,114,182,.12)'],
    lime: ['rgba(163,230,53,.2)', 'rgba(34,211,238,.14)', 'rgba(124,92,255,.12)'],
    rose: ['rgba(244,114,182,.22)', 'rgba(251,113,133,.15)', 'rgba(124,92,255,.12)'],
  }[variant] || ['rgba(124,92,255,.28)', 'rgba(34,211,238,.16)', 'rgba(244,114,182,.12)']

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <motion.div
        animate={animate ? { x: ['-4%', '5%', '-4%'], y: ['-2%', '4%', '-2%'], scale: [1, 1.08, 1] } : undefined}
        transition={animate ? { duration: 18, repeat: Infinity, ease: 'easeInOut' } : undefined}
        className="absolute -left-1/4 top-0 h-[70%] w-[70%] rounded-full blur-[90px]"
        style={{ background: `radial-gradient(circle, ${palette[0]}, transparent 68%)` }}
      />
      <motion.div
        animate={animate ? { x: ['3%', '-5%', '3%'], y: ['2%', '-3%', '2%'], scale: [1.05, 1, 1.05] } : undefined}
        transition={animate ? { duration: 22, repeat: Infinity, ease: 'easeInOut' } : undefined}
        className="absolute -right-1/4 top-1/4 h-[60%] w-[60%] rounded-full blur-[90px]"
        style={{ background: `radial-gradient(circle, ${palette[1]}, transparent 68%)` }}
      />
      <div
        className="absolute bottom-0 left-1/3 h-[50%] w-[55%] rounded-full blur-[100px]"
        style={{ background: `radial-gradient(circle, ${palette[2]}, transparent 68%)` }}
      />
    </div>
  )
}
