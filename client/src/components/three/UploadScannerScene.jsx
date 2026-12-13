import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import SceneCanvas from './SceneCanvas'
import { useGPUTier } from '../../hooks/useGPUTier'
import NeuralFallback from './NeuralFallback'

function Document({ scanning = false }) {
  const group = useRef()
  const laser = useRef()

  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.12
      group.current.rotation.x = -state.pointer.y * 0.28 + 0.02
      group.current.rotation.z = state.pointer.x * 0.16
    }
    if (laser.current) {
      laser.current.position.y = Math.sin(state.clock.elapsedTime * 1.6) * 1.22
      laser.current.material.opacity = scanning ? 0.85 : 0.32
    }
  })

  const lines = useMemo(() => Array.from({ length: 7 }, (_, index) => ({
    y: 1.05 - index * 0.29,
    width: index % 3 === 0 ? 1.28 : index % 2 === 0 ? 0.92 : 1.42,
    opacity: 0.42 - index * 0.02,
  })), [])

  return (
    <group ref={group} rotation={[0.04, -0.32, 0.03]}>
      <mesh>
        <boxGeometry args={[2.24, 2.96, 0.06]} />
        <meshPhysicalMaterial color="#dbeafe" roughness={0.32} metalness={0.08} clearcoat={0.5} transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 0, 0.036]}>
        <boxGeometry args={[2.2, 2.92, 0.01]} />
        <meshBasicMaterial color="#f8fbff" transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 1.18, 0.05]}>
        <planeGeometry args={[1.1, 0.16]} />
        <meshBasicMaterial color="#7c5cff" transparent opacity={0.85} />
      </mesh>
      {lines.map((line, index) => (
        <mesh key={index} position={[-0.92 + line.width / 2, line.y, 0.052]}>
          <planeGeometry args={[line.width, 0.056]} />
          <meshBasicMaterial color={index % 4 === 0 ? '#7c5cff' : '#94a3b8'} transparent opacity={line.opacity} />
        </mesh>
      ))}
      <mesh position={[0, -1.16, 0.052]}>
        <planeGeometry args={[0.7, 0.05]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.6} />
      </mesh>
      <mesh ref={laser} position={[0, 0, 0.09]}>
        <planeGeometry args={[2.4, 0.045]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.8} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.085]}>
        <planeGeometry args={[2.32, 0.16]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.12} blending={2} />
      </mesh>

      <Float speed={2} floatIntensity={0.4} rotationIntensity={0.2}>
        <mesh position={[1.55, 1.1, 0.3]} rotation={[0, 0, 0.2]}>
          <boxGeometry args={[0.5, 0.28, 0.03]} />
          <meshPhysicalMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.6} transparent opacity={0.6} />
        </mesh>
      </Float>
      <Float speed={1.6} floatIntensity={0.5} rotationIntensity={0.2}>
        <mesh position={[-1.6, -0.9, 0.4]} rotation={[0, 0, -0.16]}>
          <boxGeometry args={[0.46, 0.3, 0.03]} />
          <meshPhysicalMaterial color="#a3e635" emissive="#65a30d" emissiveIntensity={0.5} transparent opacity={0.55} />
        </mesh>
      </Float>
    </group>
  )
}

export default function UploadScannerScene({ scanning = false, className = '' }) {
  const { tier } = useGPUTier()
  return (
    <div className={className}>
      <SceneCanvas camera={{ position: [0, 0, 5.6], fov: 42 }} fallback={<div className="h-full w-full opacity-80"><NeuralFallback /></div>}>
        <ambientLight intensity={0.7} />
        <pointLight position={[3, 3, 4]} intensity={18} color="#7c5cff" />
        <pointLight position={[-3, -2, 3]} intensity={14} color="#22d3ee" />
        <Document scanning={scanning} />
        {tier === 'high' && (
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.75} luminanceThreshold={0.3} mipmapBlur radius={0.6} />
          </EffectComposer>
        )}
      </SceneCanvas>
    </div>
  )
}
