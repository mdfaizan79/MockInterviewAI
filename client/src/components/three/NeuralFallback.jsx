import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useDeviceCapabilities } from '../../hooks/useDeviceCapabilities'

const NODES = [
  [18, 30, 3.2], [34, 18, 2.2], [52, 26, 2.8], [70, 14, 2.2], [84, 30, 3],
  [26, 52, 2.4], [44, 46, 4.2], [62, 54, 3.4], [78, 50, 2.2], [12, 68, 2.6],
  [32, 76, 3], [52, 70, 2.3], [70, 78, 2.8], [88, 66, 2.4], [46, 88, 2.2],
]
const EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [1, 6], [2, 6], [3, 7], [4, 8],
  [5, 6], [6, 7], [7, 8], [5, 9], [5, 10], [6, 10], [7, 11], [8, 12], [9, 10],
  [10, 11], [11, 12], [12, 13], [9, 14], [10, 14], [11, 14], [12, 14], [13, 14],
]

/** Static fallback shown on low-end devices, mobile Safari or reduced motion. */
export default function NeuralFallback({ className = '', urgent = false }) {
  const reduce = useReducedMotion()
  const { lowPower } = useDeviceCapabilities()
  const still = reduce || lowPower
  const ref = useRef(null)
  const idPrefix = urgent ? 'urgent' : 'calm'

  useEffect(() => {
    if (still) return undefined
    const node = ref.current
    if (!node) return undefined
    let frame
    let t = 0
    let visible = document.visibilityState !== 'hidden'
    const loop = () => {
      if (!visible) return
      t += 0.004
      node.style.setProperty('--rot', `${Math.sin(t) * 8}deg`)
      frame = requestAnimationFrame(loop)
    }
    const onVisibility = () => {
      visible = document.visibilityState !== 'hidden'
      cancelAnimationFrame(frame)
      if (visible) frame = requestAnimationFrame(loop)
    }
    document.addEventListener('visibilitychange', onVisibility)
    frame = requestAnimationFrame(loop)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(frame)
    }
  }, [still])

  return (
    <div ref={ref} aria-hidden className={`relative h-full w-full ${className}`}>
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid meet" style={{ transform: 'rotate(var(--rot, 0deg))' }}>
        <defs>
          <radialGradient id={`${idPrefix}-orb-core`} cx="50%" cy="48%" r="46%">
            <stop offset="0%" stopColor={urgent ? '#fbbf24' : '#c4b5fd'} stopOpacity=".9" />
            <stop offset="42%" stopColor={urgent ? '#fb7185' : '#7c5cff'} stopOpacity=".55" />
            <stop offset="100%" stopColor="#070A12" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${idPrefix}-node-glow`}>
            <stop offset="0%" stopColor={urgent ? '#fde68a' : '#e0f2fe'} />
            <stop offset="100%" stopColor={urgent ? '#f59e0b' : '#7c5cff'} stopOpacity="0" />
          </radialGradient>
        </defs>
        {EDGES.map(([a, b], index) => (
          <line
            key={index}
            x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]}
            stroke={urgent ? '#fbbf24' : '#7c5cff'} strokeOpacity=".24" strokeWidth=".3"
          />
        ))}
        {[38, 30, 22].map((r, index) => (
          <circle key={r} cx="50" cy="50" r={r} fill="none" stroke={urgent ? '#fbbf24' : '#22d3ee'} strokeOpacity={0.16 - index * 0.03} strokeWidth=".4" strokeDasharray={index % 2 ? '2 4' : '1 3'} />
        ))}
        <circle cx="50" cy="50" r="34" fill={`url(#${idPrefix}-orb-core)`} />
        {NODES.map(([x, y, r], index) => (
          <circle key={index} cx={x} cy={y} r={r * 0.7} fill={`url(#${idPrefix}-node-glow)`} opacity=".7">
            {!still && <animate attributeName="opacity" values=".35;.9;.35" dur={`${3 + (index % 5) * 0.7}s`} repeatCount="indefinite" />}
          </circle>
        ))}
      </svg>
      {!still && (
        <motion.div
          className="absolute inset-[18%] rounded-full blur-2xl"
          style={{ background: urgent ? 'radial-gradient(circle,rgba(251,191,36,.25),transparent 65%)' : 'radial-gradient(circle,rgba(124,92,255,.3),transparent 65%)' }}
          animate={{ scale: [1, 1.15, 1], opacity: [0.55, 0.85, 0.55] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
    </div>
  )
}
