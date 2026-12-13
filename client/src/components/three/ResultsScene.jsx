import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import SceneCanvas from './SceneCanvas'
import NeuralFallback from './NeuralFallback'
import { useGPUTier } from '../../hooks/useGPUTier'

const STAR_SHAPE = (() => {
  const shape = new THREE.Shape()
  const points = 5
  const outer = 0.44
  const inner = 0.2
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? outer : inner
    const angle = (index * Math.PI) / points - Math.PI / 2
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (index === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  return shape
})()

function Medal({ score = 80 }) {
  const group = useRef()
  const star = useRef()
  const tier = score >= 80 ? '#a3e635' : score >= 60 ? '#fbbf24' : '#fb7185'

  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.36 + state.pointer.x * 0.3
      group.current.rotation.x = -0.06 + state.pointer.y * 0.12
    }
    if (star.current) {
      star.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.6) * 0.12
      const target = 1 + Math.sin(state.clock.elapsedTime * 1.4) * 0.02
      star.current.scale.lerp(new THREE.Vector3(target, target, target), 0.08)
    }
  })

  return (
    <group ref={group}>
      <Float speed={1.2} floatIntensity={0.5} rotationIntensity={0.1}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.18, 0.09, 24, 96]} />
          <meshStandardMaterial color={tier} metalness={0.9} roughness={0.22} emissive={tier} emissiveIntensity={0.35} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.34, 0.022, 16, 96]} />
          <meshBasicMaterial color="#e0f2fe" transparent opacity={0.5} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[1.05, 1.05, 0.12, 64]} />
          <meshPhysicalMaterial color="#0b1224" metalness={0.85} roughness={0.24} clearcoat={1} emissive="#241a63" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <coneGeometry args={[0.12, 0.32, 4]} />
          <meshStandardMaterial color={tier} metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.09]}>
          <planeGeometry args={[1.7, 1.7]} />
          <meshBasicMaterial color={tier} transparent opacity={0.06} />
        </mesh>
        <mesh ref={star} position={[0, 0, 0.17]}>
          <extrudeGeometry args={[STAR_SHAPE, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }]} />
          <meshStandardMaterial color={tier} metalness={0.95} roughness={0.18} emissive={tier} emissiveIntensity={0.55} />
        </mesh>
        {[-1.9, 1.9].map((x, index) => (
          <Float key={x} speed={1.6 + index * 0.3} floatIntensity={0.9}>
            <mesh position={[x, index ? -0.9 : 1, -0.4]} rotation={[0.2, 0.4, 0.1]}>
              <boxGeometry args={[0.34, 0.4, 0.02]} />
              <meshPhysicalMaterial color={tier} transparent opacity={0.25} metalness={0.6} roughness={0.3} />
            </mesh>
          </Float>
        ))}
      </Float>
      <ambientLight intensity={0.6} />
      <pointLight position={[3, 3, 4]} intensity={20} color={tier} />
      <pointLight position={[-3, -1, 3]} intensity={14} color="#7c5cff" />
      <pointLight position={[0, 2, -3]} intensity={10} color="#22d3ee" />
    </group>
  )
}

export default function ResultsScene({ score = 80, className = '' }) {
  const { tier } = useGPUTier()
  return (
    <div className={className}>
      <SceneCanvas camera={{ position: [0, 0, 5], fov: 42 }} fallback={<div className="h-full w-full opacity-80"><NeuralFallback /></div>}>
        <Medal score={score} />
        {tier === 'high' && (
          <EffectComposer multisampling={0}>
            <Bloom intensity={1} luminanceThreshold={0.3} mipmapBlur radius={0.7} />
          </EffectComposer>
        )}
      </SceneCanvas>
    </div>
  )
}
