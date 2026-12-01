import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'

// Generates points roughly on a sphere (evidence "sources") connected to a
// handful of nearby neighbours (agreement links) - a literal render of the
// Evidence Agreement Network concept from CEFE.
function useNetworkGeometry(count = 46, radius = 2.5) {
  return useMemo(() => {
    const points = []
    const phi = Math.PI * (3 - Math.sqrt(5)) // golden angle
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2
      const r = Math.sqrt(1 - y * y)
      const theta = phi * i
      points.push(new THREE.Vector3(Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius))
    }

    const links = []
    for (let i = 0; i < points.length; i++) {
      const distances = points
        .map((p, j) => ({ j, d: points[i].distanceTo(p) }))
        .filter((x) => x.j !== i)
        .sort((a, b) => a.d - b.d)
        .slice(0, 2)
      distances.forEach(({ j }) => {
        const key = [i, j].sort().join('-')
        links.push({ key, a: points[i], b: points[j] })
      })
    }
    const uniqueLinks = Array.from(new Map(links.map((l) => [l.key, l])).values())
    return { points, links: uniqueLinks }
  }, [count, radius])
}

function Network() {
  const group = useRef()
  const { points, links } = useNetworkGeometry()

  useFrame((_, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.09
      group.current.rotation.x = Math.sin(Date.now() * 0.00012) * 0.15
    }
  })

  return (
    <group ref={group}>
      {links.map((l) => (
        <Line
          key={l.key}
          points={[l.a, l.b]}
          color="#2F8F6E"
          lineWidth={0.6}
          transparent
          opacity={0.28}
        />
      ))}
      {points.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[i % 7 === 0 ? 0.06 : 0.035, 12, 12]} />
          <meshBasicMaterial color={i % 7 === 0 ? '#D98E2C' : '#F3EFE4'} transparent opacity={i % 7 === 0 ? 0.95 : 0.55} />
        </mesh>
      ))}
    </group>
  )
}

export default function EvidenceNetwork3D({ className = '' }) {
  return (
    <div className={className} aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 6.5], fov: 42 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.6} />
        <Network />
      </Canvas>
    </div>
  )
}
