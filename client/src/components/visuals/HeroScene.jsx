import { Float, MeshDistortMaterial, Sphere, Torus, RoundedBox, Stars } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'

function Rig() {
  const group = useRef()
  useFrame((state) => {
    if (!group.current) return
    const t = state.clock.elapsedTime
    group.current.rotation.y = Math.sin(t / 6) * 0.18
    group.current.rotation.x = Math.cos(t / 8) * 0.08
    group.current.position.y = Math.sin(t / 2) * 0.06
  })
  return <group ref={group} />
}

function SceneContent() {
  const ring = useRef()
  const ring2 = useRef()
  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (ring.current) {
      ring.current.rotation.x = t * 0.25
      ring.current.rotation.y = t * 0.18
    }
    if (ring2.current) {
      ring2.current.rotation.x = -t * 0.16
      ring2.current.rotation.z = t * 0.12
    }
  })

  return (
    <>
      <color attach="background" args={['#0f1024']} />
      <fog attach="fog" args={['#0f1024', 6, 16]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 5, 4]} intensity={1.4} color="#c7d2fe" />
      <pointLight position={[-4, -2, 3]} intensity={18} color="#8b5cf6" />
      <pointLight position={[4, 2, -2]} intensity={10} color="#6366f1" />

      <Stars radius={30} depth={20} count={900} factor={2} saturation={0} fade speed={0.6} />

      <group>
        <Float speed={1.8} rotationIntensity={0.5} floatIntensity={0.8}>
          <Sphere args={[1.15, 64, 64]} position={[0, 0, 0]}>
            <MeshDistortMaterial
              color="#6366f1"
              emissive="#312e81"
              emissiveIntensity={0.35}
              roughness={0.18}
              metalness={0.55}
              distort={0.28}
              speed={1.8}
              transparent
              opacity={0.95}
            />
          </Sphere>
        </Float>

        <group ref={ring}>
          <Torus args={[1.95, 0.06, 20, 120]} rotation={[1.2, 0.2, 0]}>
            <meshStandardMaterial color="#a5b4fc" emissive="#6366f1" emissiveIntensity={0.5} metalness={0.7} roughness={0.2} />
          </Torus>
        </group>
        <group ref={ring2}>
          <Torus args={[2.35, 0.035, 16, 120]} rotation={[0.5, 1.1, 0.2]}>
            <meshStandardMaterial color="#c4b5fd" emissive="#8b5cf6" emissiveIntensity={0.4} metalness={0.7} roughness={0.2} transparent opacity={0.8} />
          </Torus>
        </group>

        <Float speed={2.2} rotationIntensity={1.2} floatIntensity={1.2}>
          <RoundedBox args={[0.55, 0.55, 0.55]} position={[-2.4, 1.1, -0.5]} radius={0.12} smoothness={4}>
            <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.25} metalness={0.4} roughness={0.25} />
          </RoundedBox>
        </Float>
        <Float speed={1.6} rotationIntensity={1} floatIntensity={1}>
          <RoundedBox args={[0.42, 0.42, 0.42]} position={[2.5, -0.9, 0.2]} radius={0.1} smoothness={4}>
            <meshStandardMaterial color="#a78bfa" emissive="#7c3aed" emissiveIntensity={0.25} metalness={0.4} roughness={0.25} />
          </RoundedBox>
        </Float>
        <Float speed={2.4} rotationIntensity={1.4} floatIntensity={1.1}>
          <Sphere args={[0.22, 32, 32]} position={[2.2, 1.4, 0.6]}>
            <meshStandardMaterial color="#fbbf24" emissive="#d97706" emissiveIntensity={0.35} metalness={0.3} roughness={0.3} />
          </Sphere>
        </Float>
        <Float speed={1.9} rotationIntensity={1.1} floatIntensity={0.9}>
          <Sphere args={[0.16, 32, 32]} position={[-2.1, -1.3, 0.8]}>
            <meshStandardMaterial color="#34d399" emissive="#059669" emissiveIntensity={0.25} metalness={0.3} roughness={0.3} />
          </Sphere>
        </Float>
      </group>
    </>
  )
}

export default function HeroScene() {
  return (
    <>
      <SceneContent />
      <Rig />
    </>
  )
}
