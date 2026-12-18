import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { HALL } from '../../data/market.js'
import { gateTexture, groundTexture, muralTexture, pavingTexture, wallTexture } from './textures.js'

const WALL_H = 2.6
const FLAG_COLORS = ['#15803d', '#fbf3e4', '#f4c542', '#c2410c', '#0369a1', '#be185d']
const BUNTING_Z = [-18, -10, -2, 6, 14]

// The open-air market ground: red earth, a paved walkway, a painted fence,
// a mural at the far end, bunting overhead and the green-and-white gate.
export default function Hall({ decor = true }) {
  const { width, length, entranceZ } = HALL
  const ground = useMemo(() => groundTexture(), [])
  const paving = useMemo(() => pavingTexture(), [])
  const wall = useMemo(() => wallTexture(), [])
  const gate = useMemo(() => gateTexture(), [])
  const mural = useMemo(() => muralTexture(), [])

  return (
    <group>
      {/* earth floor, a little bigger than the hall so the gate stands on ground */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[width + 10, length + 14]} />
        <meshStandardMaterial map={ground} roughness={1} />
      </mesh>
      {/* paved main walkway */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 2]} receiveShadow>
        <planeGeometry args={[5, length + 14]} />
        <meshStandardMaterial map={paving} roughness={0.9} />
      </mesh>
      {/* gutters either side of the walkway */}
      {[-2.65, 2.65].map((x) => (
        <mesh key={x} position={[x, 0.04, 0]} receiveShadow>
          <boxGeometry args={[0.3, 0.08, length]} />
          <meshStandardMaterial color="#5f5750" />
        </mesh>
      ))}

      {/* painted fence walls */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * width) / 2, WALL_H / 2, 0]} receiveShadow>
          <boxGeometry args={[0.3, WALL_H, length]} />
          <meshStandardMaterial map={wall} />
        </mesh>
      ))}
      <mesh position={[0, WALL_H / 2, -length / 2]} receiveShadow>
        <boxGeometry args={[width, WALL_H, 0.3]} />
        <meshStandardMaterial map={wall} />
      </mesh>
      {/* mural board on the back wall */}
      <mesh position={[0, 3.2, -length / 2 + 0.2]}>
        <planeGeometry args={[14, 3.5]} />
        <meshStandardMaterial map={mural} />
      </mesh>
      {[-7.1, 7.1].map((x) => (
        <mesh key={x} position={[x, 2.4, -length / 2 + 0.15]} castShadow>
          <boxGeometry args={[0.25, 4.8, 0.25]} />
          <meshStandardMaterial color="#5b3a1f" />
        </mesh>
      ))}

      {/* front fence either side of the gate */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (width / 4 + 2), WALL_H / 2, entranceZ + 0.2]}>
          <boxGeometry args={[width / 2 - 4, WALL_H, 0.3]} />
          <meshStandardMaterial map={wall} />
        </mesh>
      ))}

      {/* entrance gate */}
      <group position={[0, 0, entranceZ - 0.4]}>
        {[-3.4, 3.4].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 2.9, 0]} castShadow>
              <boxGeometry args={[0.8, 5.8, 0.8]} />
              <meshStandardMaterial color="#f8f3e6" />
            </mesh>
            <mesh position={[0, 0.6, 0]}>
              <boxGeometry args={[0.95, 1.2, 0.95]} />
              <meshStandardMaterial color="#15803d" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 5.4, 0]} castShadow>
          <boxGeometry args={[8.2, 1.7, 0.5]} />
          <meshStandardMaterial color="#0f5132" />
        </mesh>
        {/* sign faces both ways */}
        <mesh position={[0, 5.4, 0.26]}>
          <planeGeometry args={[7.8, 1.6]} />
          <meshStandardMaterial map={gate} />
        </mesh>
        <mesh position={[0, 5.4, -0.26]} rotation-y={Math.PI}>
          <planeGeometry args={[7.8, 1.6]} />
          <meshStandardMaterial map={gate} />
        </mesh>
      </group>

      <Bunting />
      {decor && <Trees />}
    </group>
  )
}

// Strings of little flags and bulbs across the walkway.
function Bunting() {
  const flags = useRef()
  const bulbs = useRef()
  const { flagMatrices, flagColors, bulbMatrices } = useMemo(() => {
    const half = HALL.width / 2 - 0.3
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3(1, 1, 1)
    const flagMatrices = []
    const flagColors = []
    const bulbMatrices = []
    BUNTING_Z.forEach((z, line) => {
      let i = 0
      for (let x = -half; x <= half; x += 0.75, i++) {
        const t = x / half
        const y = 4.9 - 0.9 * (1 - t * t)
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.08 * Math.sin(i + line))
        m.compose(new THREE.Vector3(x, y, z), q, s)
        flagMatrices.push(m.clone())
        flagColors.push(new THREE.Color(FLAG_COLORS[(i + line) % FLAG_COLORS.length]))
        if (i % 3 === 1) {
          m.compose(new THREE.Vector3(x, y - 0.05, z + 0.12), new THREE.Quaternion(), s)
          bulbMatrices.push(m.clone())
        }
      }
    })
    return { flagMatrices, flagColors, bulbMatrices }
  }, [])

  const flagGeo = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-0.28, 0)
    shape.lineTo(0.28, 0)
    shape.lineTo(0, -0.5)
    shape.closePath()
    return new THREE.ShapeGeometry(shape)
  }, [])

  useLayoutEffect(() => {
    flagMatrices.forEach((mat, i) => {
      flags.current.setMatrixAt(i, mat)
      flags.current.setColorAt(i, flagColors[i])
    })
    flags.current.instanceMatrix.needsUpdate = true
    if (flags.current.instanceColor) flags.current.instanceColor.needsUpdate = true
    bulbMatrices.forEach((mat, i) => bulbs.current.setMatrixAt(i, mat))
    bulbs.current.instanceMatrix.needsUpdate = true
  }, [flagMatrices, flagColors, bulbMatrices])

  return (
    <group>
      <instancedMesh ref={flags} args={[flagGeo, undefined, flagMatrices.length]}>
        <meshStandardMaterial side={THREE.DoubleSide} roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={bulbs} args={[undefined, undefined, bulbMatrices.length]}>
        <sphereGeometry args={[0.09, 8, 6]} />
        <meshStandardMaterial color="#fff2c4" emissive="#ffcf6b" emissiveIntensity={1.4} />
      </instancedMesh>
    </group>
  )
}

// Shade trees beyond the fence.
function Trees() {
  const spots = [
    [-15, -16], [-15, -4], [-15, 9], [15, -12], [15, 2], [15, 15], [-6, -27], [7, -27], [-13, 27], [13, 27],
  ]
  return (
    <group>
      {spots.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]} scale={0.9 + (i % 3) * 0.15}>
          <mesh position={[0, 2, 0]}>
            <cylinderGeometry args={[0.25, 0.35, 4, 6]} />
            <meshStandardMaterial color="#5b3a1f" />
          </mesh>
          <mesh position={[0, 4.8, 0]}>
            <icosahedronGeometry args={[2.2, 0]} />
            <meshStandardMaterial color={i % 2 ? '#2f6b2f' : '#3f7d32'} flatShading />
          </mesh>
          <mesh position={[0.9, 5.6, 0.4]}>
            <icosahedronGeometry args={[1.4, 0]} />
            <meshStandardMaterial color="#4f8f3a" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}
