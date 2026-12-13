import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import SceneCanvas from './SceneCanvas'

const COOL = new THREE.Color('#38bdf8')
const WARM = new THREE.Color('#fbbf24')
const HOT = new THREE.Color('#fb7185')

function ParticleField({ urgency = 0 }) {
  const points = useRef()
  const material = useRef()
  const target = useMemo(() => new THREE.Color(), [])

  const positions = useMemo(() => {
    const array = new Float32Array(700 * 3)
    for (let index = 0; index < 700; index += 1) {
      const radius = 3 + Math.random() * 7
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      array[index * 3] = radius * Math.sin(phi) * Math.cos(theta)
      array[index * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.65
      array[index * 3 + 2] = radius * Math.cos(phi)
    }
    return array
  }, [])

  useFrame((state, delta) => {
    if (points.current) {
      points.current.rotation.y += delta * 0.018
      points.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.06) * 0.08
    }
    if (material.current) {
      if (urgency > 0.8) target.copy(HOT)
      else if (urgency > 0.4) target.lerpColors(COOL, WARM, (urgency - 0.4) / 0.4)
      else target.copy(COOL)
      material.current.color.lerp(target, 0.05)
      material.current.opacity = 0.35 + urgency * 0.45
    }
  })

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={material} size={0.035} sizeAttenuation transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} color="#38bdf8" />
    </points>
  )
}

function DriftRings({ urgency = 0 }) {
  const group = useRef()
  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.z += delta * (0.02 + urgency * 0.05)
      group.current.rotation.x = 0.3 + Math.sin(state.clock.elapsedTime * 0.1) * 0.06
    }
  })
  const color = urgency > 0.8 ? '#fb7185' : urgency > 0.4 ? '#fbbf24' : '#22d3ee'
  return (
    <group ref={group}>
      {[3.2, 4.1, 5.2].map((radius, index) => (
        <mesh key={radius} rotation={[Math.PI / 2.2, 0, index * 0.6]}>
          <torusGeometry args={[radius, 0.004, 6, 96]} />
          <meshBasicMaterial color={color} transparent opacity={0.14 - index * 0.03} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
    </group>
  )
}

export default function TestAmbientScene({ urgency = 0, className = '' }) {
  return (
    <div className={className} aria-hidden>
      <SceneCanvas
        camera={{ position: [0, 0, 8], fov: 52 }}
        fallback={<div className="h-full w-full bg-[radial-gradient(ellipse_at_50%_40%,rgba(56,189,248,.08),transparent_65%)]" />}
        className="h-full w-full"
      >
        <ParticleField urgency={urgency} />
        <DriftRings urgency={urgency} />
      </SceneCanvas>
    </div>
  )
}
