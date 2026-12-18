const TONES = {
  proven: { color: '#a3e635', emissive: '#65a30d', metalness: 0.95, roughness: 0.18, shine: 1 },
  shaky: { color: '#fbbf24', emissive: '#b45309', metalness: 0.85, roughness: 0.3, shine: 0.7 },
  notshown: { color: '#64748b', emissive: '#1e293b', metalness: 0.4, roughness: 0.6, shine: 0.2 },
}

/** Lightweight static shield shown on phones/low-power devices instead of WebGL. */
export default function ProofShieldFallback({ tone = 'Proven', className = '' }) {
  const key = String(tone).toLowerCase().replace(/\s+/g, '')
  const config = TONES[key] || TONES.notshown
  return (
    <div className={`flex h-full w-full items-center justify-center ${className}`}>
      <svg viewBox="0 0 120 140" className="h-full max-h-48 w-full max-w-full" role="img" aria-label={`${tone} proof badge`}>
        <defs>
          <linearGradient id={`shield-${key}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={config.color} />
            <stop offset="100%" stopColor={config.emissive} />
          </linearGradient>
        </defs>
        <path d="M60 6 L110 28 L110 66 Q108 108 60 132 Q12 108 10 66 L10 28 Z" fill={`url(#shield-${key})`} opacity="0.85" />
        <path d="M60 16 L100 34 L100 66 Q98 100 60 120 Q22 100 20 66 L20 34 Z" fill="none" stroke="#fff" strokeOpacity=".35" />
        <text x="60" y="74" textAnchor="middle" fontSize="30" fill="#0b1206" fontWeight="800">✓</text>
      </svg>
    </div>
  )
}
