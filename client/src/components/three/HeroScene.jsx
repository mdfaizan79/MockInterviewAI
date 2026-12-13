import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import SceneCanvas from './SceneCanvas'
import NeuralFallback from './NeuralFallback'
import { useGPUTier } from '../../hooks/useGPUTier'
import { useReducedMotion } from '../../hooks/useReducedMotion'

const NODE_COLORS = ['#7c5cff', '#22d3ee', '#f472b6', '#a3e635', '#c4b5fd']
const TILE_LABELS = [
  { label: 'React', tone: 'text-cyan-300', position: 'left-[2%] top-[16%]', delay: '0s' },
  { label: 'Node.js', tone: 'text-lime-300', position: 'right-[0%] top-[10%]', delay: '-1.4s' },
  { label: 'Python', tone: 'text-amber-300', position: 'right-[4%] bottom-[24%]', delay: '-2.8s' },
  { label: 'SQL', tone: 'text-violet-300', position: 'left-[0%] bottom-[18%]', delay: '-0.8s' },
  { label: 'Java', tone: 'text-rose-300', position: 'left-[18%] bottom-[2%]', delay: '-2s' },
  { label: 'MongoDB', tone: 'text-emerald-300', position: 'right-[18%] bottom-[0%]', delay: '-3.4s' },
]

function NeuralOrb({ quality = 'high' }) {
  const group = useRef()
  const nodesRef = useRef()
  const ringA = useRef()
  const ringB = useRef()

  const { nodes, geometry, count } = useMemo(() => {
    const base = new THREE.IcosahedronGeometry(1.62, 2)
    const position = base.attributes.position
    const list = []
    const seen = new Set()
    for (let index = 0; index < position.count; index += 1) {
      const key = [
        position.getX(index).toFixed(2),
        position.getY(index).toFixed(2),
        position.getZ(index).toFixed(2),
      ].join(',')
      if (seen.has(key)) continue
      seen.add(key)
      list.push(new THREE.Vector3(position.getX(index), position.getY(index), position.getZ(index)))
    }

    const vertices = []
    for (let a = 0; a < list.length; a += 1) {
      for (let b = a + 1; b < list.length; b += 1) {
        if (list[a].distanceTo(list[b]) < 0.62) {
          vertices.push(list[a].x, list[a].y, list[a].z, list[b].x, list[b].y, list[b].z)
        }
      }
    }
    const lineGeometry = new THREE.BufferGeometry()
    lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))

    return { nodes: list, geometry: lineGeometry, count: list.length }
  }, [])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    if (group.current) {
      group.current.rotation.y += delta * 0.12
      group.current.rotation.x = Math.sin(t * 0.24) * 0.12 + state.pointer.y * 0.16
      group.current.rotation.z = Math.cos(t * 0.18) * 0.06
      group.current.position.x = state.pointer.x * 0.22
      group.current.position.y = -state.pointer.y * 0.16
    }
    if (nodesRef.current) {
      nodes.forEach((node, index) => {
        const scale = 0.026 + (index % 4) * 0.008 + Math.sin(t * 1.6 + index) * 0.008
        dummy.position.copy(node)
        dummy.scale.setScalar(scale)
        dummy.updateMatrix()
        nodesRef.current.setMatrixAt(index, dummy.matrix)
      })
      nodesRef.current.instanceMatrix.needsUpdate = true
    }
    if (ringA.current) ringA.current.rotation.z += delta * 0.22
    if (ringB.current) ringB.current.rotation.z -= delta * 0.16
  })

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[1.5, 32, 32]} />
        <meshPhysicalMaterial
          color="#0b1224"
          emissive="#241a63"
          emissiveIntensity={0.6}
          roughness={0.25}
          metalness={0.4}
          transparent
          opacity={0.9}
          clearcoat={0.8}
        />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[1.62, 2]} />
        <meshBasicMaterial color="#7c5cff" wireframe transparent opacity={0.14} />
      </mesh>
      <lineSegments geometry={geometry}>
        <lineBasicMaterial color="#8b7cff" transparent opacity={0.42} blending={THREE.AdditiveBlending} />
      </lineSegments>
      <instancedMesh ref={nodesRef} args={[null, null, count]} castShadow={false}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color="#dbeafe" toneMapped={false} />
      </instancedMesh>
      <group ref={ringA}>
        <mesh rotation={[Math.PI / 2.15, 0, 0]}>
          <torusGeometry args={[2.15, 0.008, 8, 128]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} />
        </mesh>
        <mesh rotation={[Math.PI / 2.15, 0, 0]}>
          <torusGeometry args={[2.4, 0.003, 8, 128]} />
          <meshBasicMaterial color="#7c5cff" transparent opacity={0.32} />
        </mesh>
      </group>
      <group ref={ringB} rotation={[0.6, 0.3, 0.4]}>
        <mesh>
          <torusGeometry args={[1.96, 0.006, 8, 128]} />
          <meshBasicMaterial color="#f472b6" transparent opacity={0.42} />
        </mesh>
      </group>

      {quality === 'high' && (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.9} luminanceThreshold={0.22} luminanceSmoothing={0.4} mipmapBlur radius={0.7} />
          <Vignette eskil={false} offset={0.18} darkness={0.72} />
        </EffectComposer>
      )}
    </group>
  )
}

function FallbackTiles() {
  return (
    <div className="pointer-events-none absolute inset-0">
      {TILE_LABELS.map(tile => (
        <span
          key={tile.label}
          className={`glass absolute ${tile.position} animate-float rounded-xl px-2.5 py-1.5 font-mono text-[10px] font-semibold ${tile.tone}`}
          style={{ animationDelay: tile.delay }}
        >
          {tile.label}
        </span>
      ))}
    </div>
  )
}

export default function HeroScene({ className = '' }) {
  const { tier } = useGPUTier()
  const reduce = useReducedMotion()

  return (
    <div className={`relative ${className}`}>
      <div className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(124,92,255,.22),transparent_62%)] blur-3xl" />
      <SceneCanvas
        className="h-full w-full"
        camera={{ position: [0, 0, 5.4], fov: 44 }}
        fallback={<NeuralFallback />}
      >
        <ambientLight intensity={0.55} />
        <pointLight position={[4, 3, 4]} intensity={22} color="#7c5cff" distance={14} />
        <pointLight position={[-4, -2, 3]} intensity={16} color="#22d3ee" distance={12} />
        <pointLight position={[0, -4, -3]} intensity={10} color="#f472b6" distance={12} />
        <NeuralOrb quality={tier === 'high' ? 'high' : 'low'} />
        <Float speed={1.4} rotationIntensity={0.5} floatIntensity={0.7}>
          <mesh position={[2.2, 1.1, 0.6]} rotation={[0.3, -0.4, 0.15]}>
            <boxGeometry args={[0.58, 0.76, 0.02]} />
            <meshPhysicalMaterial color="#cbd5f5" roughness={0.3} metalness={0.1} transparent opacity={0.55} />
          </mesh>
        </Float>
        <Float speed={1.1} rotationIntensity={0.4} floatIntensity={0.9}>
          <mesh position={[-2.15, -0.9, 0.9]} rotation={[-0.2, 0.5, -0.12]}>
            <boxGeometry args={[0.5, 0.66, 0.02]} />
            <meshPhysicalMaterial color="#bae6fd" roughness={0.35} metalness={0.1} transparent opacity={0.45} />
          </mesh>
        </Float>
      </SceneCanvas>
      {reduce && <FallbackTiles />}
      {!reduce && (
        <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden>
          {TILE_LABELS.map(tile => (
            <span
              key={tile.label}
              className={`glass absolute ${tile.position} animate-float rounded-xl px-2.5 py-1.5 font-mono text-[10px] font-semibold ${tile.tone}`}
              style={{ animationDelay: tile.delay }}
            >
              {tile.label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
