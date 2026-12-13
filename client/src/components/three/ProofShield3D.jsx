import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'
import SceneCanvas from './SceneCanvas'

const TONES = {
  proven: { color: '#a3e635', emissive: '#65a30d', metalness: 0.95, roughness: 0.18, shine: 1 },
  shaky: { color: '#fbbf24', emissive: '#b45309', metalness: 0.85, roughness: 0.3, shine: 0.7 },
  notShown: { color: '#64748b', emissive: '#1e293b', metalness: 0.4, roughness: 0.6, shine: 0.2 },
}

const SHIELD = (() => {
  const shape = new THREE.Shape()
  shape.moveTo(0, 1.15)
  shape.lineTo(0.95, 0.82)
  shape.lineTo(0.95, -0.15)
  shape.quadraticCurveTo(0.92, -0.95, 0, -1.28)
  shape.quadraticCurveTo(-0.92, -0.95, -0.95, -0.15)
  shape.lineTo(-0.95, 0.82)
  shape.closePath()
  return shape
})()

function Shield({ tone = 'proven', showCrack = false }) {
  const group = useRef()
  const shine = useRef()
  const config = TONES[tone] || TONES.notShown

  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.4
      group.current.rotation.x = -state.pointer.y * 0.18
      group.current.rotation.z = state.pointer.x * 0.14
    }
    if (shine.current) shine.current.position.x = (Math.sin(state.clock.elapsedTime * 1.1) * 0.5)
  })

  return (
    <group ref={group}>
      <Float speed={1.4} floatIntensity={0.5}>
        <mesh>
          <extrudeGeometry args={[SHIELD, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3 }]} />
          <meshStandardMaterial color={config.color} emissive={config.emissive} emissiveIntensity={0.35 * config.shine} metalness={config.metalness} roughness={config.roughness} />
        </mesh>
        <mesh position={[0, 0, 0.24]}>
          <planeGeometry args={[0.9, 0.9]} />
          <meshBasicMaterial color={config.color} transparent opacity={0.14} />
        </mesh>
        <mesh ref={shine} position={[0, 0, 0.25]}>
          <planeGeometry args={[0.3, 1.9]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.18 * config.shine} blending={THREE.AdditiveBlending} />
        </mesh>
        {showCrack && (
          <group position={[0, 0, 0.25]}>
            {[0.2, -0.3, 0.45].map((offset, index) => (
              <mesh key={offset} position={[offset, offset * 0.6, 0]} rotation={[0, 0, index % 2 ? 0.7 : -0.5]}>
                <planeGeometry args={[0.05, 0.62]} />
                <meshBasicMaterial color="#1c1917" transparent opacity={0.65} />
              </mesh>
            ))}
          </group>
        )}
      </Float>
      <ambientLight intensity={0.7} />
      <pointLight position={[2, 2, 4]} intensity={16} color={config.color} />
      <pointLight position={[-3, -1, 2]} intensity={10} color="#7c5cff" />
    </group>
  )
}

/** Small 3D proof shield used in the Resume Proof section. */
export default function ProofShield3D({ tone = 'proven', cracked = false, className = '' }) {
  const key = String(tone).toLowerCase().replace(/\s+/g, '')
  return (
    <div className={className} role="img" aria-label={`${tone} proof badge`}>
      <SceneCanvas camera={{ position: [0, 0, 4.3], fov: 40 }} fallback={<CssShield tone={tone} />}>
        <Shield tone={key === 'notshown' ? 'notShown' : key} showCrack={cracked || key === 'shaky'} />
      </SceneCanvas>
    </div>
  )
}

function CssShield({ tone = 'Proven' }) {
  const key = String(tone).toLowerCase().replace(/\s+/g, '')
  const config = TONES[key] || TONES.notShown
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 120 140" className="h-full max-h-48" aria-hidden>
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
