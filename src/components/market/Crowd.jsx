import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

const CLOTHES = ['#c2410c', '#15803d', '#7c3aed', '#f4c542', '#0369a1', '#be185d', '#0f766e', '#fbf3e4', '#a16207']
const SKIN = ['#5a3825', '#6b4430', '#7d5038', '#4a2e1f', '#8a5a3c']

// A few shoppers and traders so the market feels alive. Two instanced meshes
// (bodies and heads) keep it to a couple of draw calls, even on phones.
export default function Crowd({ slots, count = 16 }) {
  const bodies = useRef()
  const heads = useRef()

  const people = useMemo(() => {
    let seed = 7
    const rand = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    const list = []
    // traders standing behind some counters, and browsers in front of stalls
    slots.forEach((slot, i) => {
      const dir = slot.side === 'left' ? 1 : -1
      if (slot.shop) list.push({ kind: 'stand', x: slot.x + dir * 0.2, z: slot.z + (rand() - 0.5) * 1.5, face: dir })
      if (i % 2 === 0) list.push({ kind: 'stand', x: slot.x + dir * 3.1, z: slot.z + (rand() - 0.5) * 2, face: -dir })
    })
    // walkers going up and down the walkway
    for (let i = 0; i < 12; i++) {
      list.push({ kind: 'walk', x: (rand() - 0.5) * 3.6, speed: 0.6 + rand() * 0.6, phase: rand() * 100 })
    }
    return list.slice(0, count).map((p, i) => ({
      ...p,
      height: 0.92 + rand() * 0.16,
      cloth: new THREE.Color(CLOTHES[i % CLOTHES.length]),
      skin: new THREE.Color(SKIN[Math.floor(rand() * SKIN.length)]),
    }))
  }, [slots, count])

  const place = (p, i, t) => placePerson(bodies.current, heads.current, p, i, t)


  useLayoutEffect(() => {
    people.forEach((p, i) => {
      bodies.current.setColorAt(i, p.cloth)
      heads.current.setColorAt(i, p.skin)
      place(p, i, 0)
    })
    bodies.current.instanceMatrix.needsUpdate = true
    heads.current.instanceMatrix.needsUpdate = true
    bodies.current.instanceColor.needsUpdate = true
    heads.current.instanceColor.needsUpdate = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    let moved = false
    people.forEach((p, i) => {
      if (p.kind === 'walk') {
        place(p, i, t)
        moved = true
      }
    })
    if (moved) {
      bodies.current.instanceMatrix.needsUpdate = true
      heads.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, people.length]} castShadow>
        <capsuleGeometry args={[0.24, 0.85, 3, 8]} />
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, people.length]} castShadow>
        <sphereGeometry args={[0.16, 10, 8]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
    </group>
  )
}

const tmp = new THREE.Object3D()

function placePerson(bodies, heads, p, i, t) {
  let x = p.x
  let z = p.z
  let yaw = p.face > 0 ? Math.PI / 2 : -Math.PI / 2
  let bob = 0
  if (p.kind === 'walk') {
    const span = 36
    const d = (t * p.speed + p.phase) % (span * 2)
    const forward = d < span
    z = 18 - (forward ? d : span * 2 - d)
    yaw = forward ? 0 : Math.PI
    bob = Math.abs(Math.sin(t * p.speed * 6 + p.phase)) * 0.04
  }
  tmp.position.set(x, 0.78 * p.height + bob, z)
  tmp.rotation.set(0, yaw, 0)
  tmp.scale.set(1, p.height, 1)
  tmp.updateMatrix()
  bodies.setMatrixAt(i, tmp.matrix)
  tmp.position.y = 1.58 * p.height + bob
  tmp.scale.set(1, 1, 1)
  tmp.updateMatrix()
  heads.setMatrixAt(i, tmp.matrix)
}
