import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { HALL, SQUARE, STREET_B, UMBRELLAS } from '../../data/market.js'
import {
  gateTexture,
  groundTexture,
  muralTexture,
  pavingTexture,
  pillarTexture,
  plazaTexture,
  umbrellaTexture,
  wallTexture,
} from './textures.js'

const WALL_H = 2.6
const FLAG_COLORS = ['#15803d', '#fbf3e4', '#f4c542', '#c2410c', '#0369a1', '#be185d']
const BUNTING_Z = [-14, -6, 2, 10, 17]

// The open-air market: red earth, a paved walkway from the gate to the square,
// painted fence walls, bunting overhead and trees beyond the fence.
export default function Hall({ decor = true }) {
  const { width, entranceZ, backZ } = HALL
  const length = entranceZ - backZ
  const midZ = (entranceZ + backZ) / 2
  const walkEnd = SQUARE.z + SQUARE.radius - 0.5 // where the walkway meets the square
  const walkLen = entranceZ + 4 - walkEnd

  const ground = useMemo(() => groundTexture(), [])
  const paving = useMemo(() => pavingTexture(), [])
  const wall = useMemo(() => wallTexture(), [])
  const mural = useMemo(() => muralTexture(), [])
  const eastFence = [
    [backZ, STREET_B.z - STREET_B.openingHalf],
    [STREET_B.z + STREET_B.openingHalf, entranceZ],
  ]

  return (
    <group>
      {/* earth floor, bigger than the hall so the gate and trees stand on ground */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, midZ + 3]} receiveShadow>
        <planeGeometry args={[width + 24, length + 22]} />
        <meshStandardMaterial map={ground} roughness={1} />
      </mesh>
      {/* paved main walkway, from outside the gate to the square */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, walkEnd + walkLen / 2]} receiveShadow>
        <planeGeometry args={[5, walkLen]} />
        <meshStandardMaterial map={paving} roughness={0.9} />
      </mesh>
      {/* gutters either side of the walkway */}
      {[-2.65, 2.65].map((x) => (
        <mesh key={x} position={[x, 0.04, (walkEnd + entranceZ) / 2]} receiveShadow>
          <boxGeometry args={[0.3, 0.08, entranceZ - walkEnd]} />
          <meshStandardMaterial color="#5f5750" />
        </mesh>
      ))}

      {/* painted fence walls; the east one has an opening onto Second Street */}
      <mesh position={[-width / 2, WALL_H / 2, midZ]} receiveShadow>
        <boxGeometry args={[0.3, WALL_H, length]} />
        <meshStandardMaterial map={wall} />
      </mesh>
      {eastFence.map(([z1, z2]) => (
        <mesh key={z1} position={[width / 2, WALL_H / 2, (z1 + z2) / 2]} receiveShadow>
          <boxGeometry args={[0.3, WALL_H, z2 - z1]} />
          <meshStandardMaterial map={wall} />
        </mesh>
      ))}
      <mesh position={[0, WALL_H / 2, backZ]} receiveShadow>
        <boxGeometry args={[width, WALL_H, 0.3]} />
        <meshStandardMaterial map={wall} />
      </mesh>
      {/* mural board on the back wall, behind the square */}
      <mesh position={[0, 3.2, backZ + 0.2]}>
        <planeGeometry args={[14, 3.5]} />
        <meshStandardMaterial map={mural} />
      </mesh>
      {[-7.1, 7.1].map((x) => (
        <mesh key={x} position={[x, 2.4, backZ + 0.15]} castShadow>
          <boxGeometry args={[0.25, 4.8, 0.25]} />
          <meshStandardMaterial color="#5b3a1f" />
        </mesh>
      ))}

      {/* front fence either side of the gate */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (width / 4 + 2.4), WALL_H / 2, entranceZ + 0.2]}>
          <boxGeometry args={[width / 2 - 4.8, WALL_H, 0.3]} />
          <meshStandardMaterial map={wall} />
        </mesh>
      ))}

      <Gate z={entranceZ} decor={decor} />
      <Square decor={decor} />
      <Bunting />
      {decor && <Trees />}
    </group>
  )
}

// The entrance: two painted pillars, an arch, the big AHIWA sign facing both
// ways, flags on top and a lamp on each pillar.
function Gate({ z, decor }) {
  const sign = useMemo(() => gateTexture(), [])
  const pillar = useMemo(() => pillarTexture(), [])
  const archGeo = useMemo(() => {
    // a flat arch: the top half of a ring, extruded to the pillars' depth
    const outer = 4.6
    const inner = 3.9
    const shape = new THREE.Shape()
    shape.absarc(0, 0, outer, 0, Math.PI, false)
    shape.lineTo(-inner, 0)
    shape.absarc(0, 0, inner, Math.PI, 0, true)
    shape.closePath()
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false, curveSegments: decor ? 24 : 12 })
    g.translate(0, 0, -0.3)
    return g
  }, [decor])

  return (
    <group position={[0, 0, z - 0.4]}>
      {[-4.1, 4.1].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {/* base */}
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.35, 1, 1.35]} />
            <meshStandardMaterial color="#15803d" roughness={0.8} />
          </mesh>
          {/* painted shaft */}
          <mesh position={[0, 3.4, 0]} castShadow>
            <boxGeometry args={[1, 4.8, 1]} />
            <meshStandardMaterial map={pillar} roughness={0.85} />
          </mesh>
          {/* cap */}
          <mesh position={[0, 5.9, 0]} castShadow>
            <boxGeometry args={[1.3, 0.22, 1.3]} />
            <meshStandardMaterial color="#f8f3e6" />
          </mesh>
          {/* lamp */}
          <mesh position={[0, 6.25, 0]}>
            <sphereGeometry args={[0.24, 12, 10]} />
            <meshStandardMaterial color="#fff2c4" emissive="#ffc56b" emissiveIntensity={1.6} />
          </mesh>
          {/* flag pole and flag */}
          <mesh position={[0, 7.4, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 2.2, 6]} />
            <meshStandardMaterial color="#d6d3d1" metalness={0.4} roughness={0.4} />
          </mesh>
          <Flag x={0.45} y={8.05} />
        </group>
      ))}
      {/* arch over the walkway */}
      <mesh geometry={archGeo} position={[0, 5.6, 0]} castShadow>
        <meshStandardMaterial color="#0f5132" roughness={0.7} />
      </mesh>
      {/* sign board, both faces */}
      <mesh position={[0, 6.9, 0]} castShadow>
        <boxGeometry args={[7.4, 2.3, 0.4]} />
        <meshStandardMaterial color="#0b4a2c" />
      </mesh>
      <mesh position={[0, 6.9, 0.21]}>
        <planeGeometry args={[7.2, 2.25]} />
        <meshStandardMaterial map={sign} />
      </mesh>
      <mesh position={[0, 6.9, -0.21]} rotation-y={Math.PI}>
        <planeGeometry args={[7.2, 2.25]} />
        <meshStandardMaterial map={sign} />
      </mesh>
    </group>
  )
}

// A green-white-green flag.
function Flag({ x, y }) {
  return (
    <group position={[x, y, 0]}>
      {['#15803d', '#fbf6ee', '#15803d'].map((c, i) => (
        <mesh key={i} position={[(i - 1) * 0.3, 0, 0]}>
          <planeGeometry args={[0.3, 0.55]} />
          <meshStandardMaterial color={c} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

// The square at the far end: laid stone, a big shade tree on a round seat,
// traders under striped umbrellas and benches.
function Square({ decor }) {
  const plaza = useMemo(() => plazaTexture(), [])
  const { x, z, radius, seatRadius } = SQUARE
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[x, 0.015, z]} receiveShadow>
        <circleGeometry args={[radius, decor ? 48 : 24]} />
        <meshStandardMaterial map={plaza} roughness={0.95} />
      </mesh>
      {/* kerb around the edge */}
      <mesh rotation-x={-Math.PI / 2} position={[x, 0.03, z]}>
        <ringGeometry args={[radius - 0.15, radius + 0.1, decor ? 48 : 24]} />
        <meshStandardMaterial color="#8a7a66" />
      </mesh>

      {/* round seat around the tree */}
      <group position={[x, 0, z]}>
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[seatRadius, seatRadius + 0.1, 0.5, decor ? 32 : 16]} />
          <meshStandardMaterial color="#e8dcc6" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.52, 0]}>
          <cylinderGeometry args={[seatRadius + 0.12, seatRadius + 0.12, 0.06, decor ? 32 : 16]} />
          <meshStandardMaterial color="#9a3412" />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <cylinderGeometry args={[seatRadius - 0.35, seatRadius - 0.35, 0.04, 16]} />
          <meshStandardMaterial color="#5b3a1f" roughness={1} />
        </mesh>
        <ShadeTree decor={decor} />
      </group>

      {UMBRELLAS.map((u) => (
        <Umbrella key={`${u.x},${u.z}`} {...u} decor={decor} />
      ))}

      {decor &&
        [
          [-4.2, -20.2, 0.6],
          [4.2, -20.2, -0.6],
          [-5.4, -31.8, 2.4],
          [5.4, -31.8, -2.4],
        ].map(([bx, bz, ry], i) => <Bench key={i} x={bx} z={bz} ry={ry} />)}
    </group>
  )
}

// A wide umbrella tree (like an old iroko): thick trunk, spreading branches
// and a broad, layered crown that gives the square its shade.
function ShadeTree({ decor }) {
  const leaves = ['#2f6b2f', '#3f7d32', '#4f8f3a', '#356f2c']
  const crown = decor
    ? [
        [0, 6.4, 0, 3.4],
        [2.4, 6, 1.2, 2.4],
        [-2.3, 6.1, -1, 2.5],
        [1, 6.6, -2.4, 2.3],
        [-1.3, 6.3, 2.3, 2.3],
        [0.2, 7.6, 0.3, 2.2],
      ]
    : [
        [0, 6.4, 0, 3.6],
        [1.8, 6.2, 1.5, 2.4],
        [-1.8, 6.4, -1.3, 2.4],
      ]
  return (
    <group>
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.8, 5.2, 10]} />
        <meshStandardMaterial color="#5b3a1f" roughness={1} />
      </mesh>
      {[0, 1.3, 2.6, 3.9, 5.2].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 1.1, 4.9, Math.sin(a) * 1.1]} rotation={[Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]} castShadow>
          <cylinderGeometry args={[0.14, 0.26, 2.6, 6]} />
          <meshStandardMaterial color="#5b3a1f" roughness={1} />
        </mesh>
      ))}
      {crown.map(([cx, cy, cz, r], i) => (
        <mesh key={i} position={[cx, cy, cz]} scale={[1, 0.62, 1]} castShadow>
          <icosahedronGeometry args={[r, decor ? 1 : 0]} />
          <meshStandardMaterial color={leaves[i % leaves.length]} flatShading roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

const TABLE_GOODS = {
  tomatoes: ['#d62828', '#e85d04', '#c1121f'],
  oranges: ['#f77f00', '#fcbf49', '#2d6a4f'],
  peppers: ['#c1121f', '#ffba08', '#2d6a4f'],
  grains: ['#e9d8a6', '#bb9457', '#f2e8cf'],
  drinks: ['#2a9d8f', '#e76f51', '#f4a261'],
}

// A striped market umbrella over a small table of goods in bowls.
function Umbrella({ x, z, color, goods, decor }) {
  const cloth = useMemo(() => umbrellaTexture(color), [color])
  const colors = TABLE_GOODS[goods] ?? TABLE_GOODS.tomatoes
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.3, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 2.6, 6]} />
        <meshStandardMaterial color="#e7e5e4" metalness={0.3} roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.75, 0]} castShadow>
        <coneGeometry args={[1.9, 0.75, 8, 1, true]} />
        <meshStandardMaterial map={cloth} side={THREE.DoubleSide} roughness={0.85} />
      </mesh>
      {/* table */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.06, 0.9]} />
        <meshStandardMaterial color="#8b5a2b" />
      </mesh>
      {decor ? (
        [[-0.68, -0.38], [0.68, -0.38], [-0.68, 0.38], [0.68, 0.38]].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.35, lz]}>
            <boxGeometry args={[0.06, 0.7, 0.06]} />
            <meshStandardMaterial color="#6b4423" />
          </mesh>
        ))
      ) : (
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[1.3, 0.7, 0.7]} />
          <meshStandardMaterial color="#6b4423" />
        </mesh>
      )}
      {/* enamel bowls heaped with goods */}
      {[-0.45, 0, 0.45].map((bx, i) => (
        <group key={bx} position={[bx, 0.8, i === 1 ? 0.12 : -0.08]}>
          <mesh>
            <cylinderGeometry args={[0.2, 0.13, 0.1, 12]} />
            <meshStandardMaterial color={['#f8f3e6', '#3b82f6', '#f8f3e6'][i]} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <sphereGeometry args={[0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={colors[i]} roughness={0.7} />
          </mesh>
        </group>
      ))}
      {decor && (
        // a plastic stool for the trader
        <mesh position={[0, 0.22, -0.8]}>
          <cylinderGeometry args={[0.17, 0.2, 0.44, 10]} />
          <meshStandardMaterial color={goods === 'drinks' ? '#dc2626' : '#2563eb'} roughness={0.5} />
        </mesh>
      )}
    </group>
  )
}

function Bench({ x, z, ry }) {
  return (
    <group position={[x, 0, z]} rotation-y={ry}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.08, 0.45]} />
        <meshStandardMaterial color="#8b5a2b" />
      </mesh>
      {[-0.75, 0.75].map((lx) => (
        <mesh key={lx} position={[lx, 0.22, 0]}>
          <boxGeometry args={[0.1, 0.44, 0.4]} />
          <meshStandardMaterial color="#57534e" />
        </mesh>
      ))}
    </group>
  )
}

// Strings of little flags and bulbs across the walkway and the square.
function Bunting() {
  const flags = useRef()
  const bulbs = useRef()
  const { flagMatrices, flagColors, bulbMatrices } = useMemo(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const s = new THREE.Vector3(1, 1, 1)
    const up = new THREE.Vector3(0, 1, 0)
    const flagMatrices = []
    const flagColors = []
    const bulbMatrices = []
    const addLine = (a, b, sagDepth, line) => {
      const len = a.distanceTo(b)
      const steps = Math.max(2, Math.round(len / 0.75))
      const dirYaw = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const p = a.clone().lerp(b, t)
        p.y -= sagDepth * 4 * t * (1 - t)
        q.setFromAxisAngle(up, dirYaw + 0.08 * Math.sin(i + line))
        m.compose(p, q, s)
        flagMatrices.push(m.clone())
        flagColors.push(new THREE.Color(FLAG_COLORS[(i + line) % FLAG_COLORS.length]))
        if (i % 3 === 1) {
          m.compose(p.clone().setY(p.y - 0.05), new THREE.Quaternion(), s)
          bulbMatrices.push(m.clone())
        }
      }
    }
    const half = HALL.width / 2 - 0.3
    BUNTING_Z.forEach((z, line) => addLine(new THREE.Vector3(-half, 4.9, z), new THREE.Vector3(half, 4.9, z), 0.9, line))
    // from the tree out to the edges of the square, like spokes
    const { x, z } = SQUARE
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3
      addLine(new THREE.Vector3(x, 5.2, z), new THREE.Vector3(x + Math.cos(a) * 8.6, 3.6, z + Math.sin(a) * 8.6), 0.5, k + 3)
    }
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

// Shade trees and palms beyond the fence.
function Trees() {
  const spots = [
    [-16, -30], [-16, -16], [-16, -4], [-16, 9], [16, -10], [16, 2], [16, 15], [-6, -40], [7, -40],
    [-14, 27], [14, 27],
    // beyond Second Street's fences
    [20, -40], [33, -40.5], [45, -40], [52, -30], [51, -20], [27, -12], [40, -12],
  ]
  return (
    <group>
      {spots.map(([x, z], i) =>
        i % 3 === 2 ? (
          <Palm key={i} x={x} z={z} />
        ) : (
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
        ),
      )}
    </group>
  )
}

// A palm tree: a leaning trunk and a ring of drooping fronds.
function Palm({ x, z }) {
  return (
    <group position={[x, 0, z]} rotation-z={0.06}>
      <mesh position={[0, 3.5, 0]}>
        <cylinderGeometry args={[0.18, 0.3, 7, 7]} />
        <meshStandardMaterial color="#7a5a3a" roughness={1} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 1.2, 6.8, Math.sin(a) * 1.2]} rotation={[0, -a, -0.35]}>
            <boxGeometry args={[2.6, 0.04, 0.5]} />
            <meshStandardMaterial color={i % 2 ? '#3f7d32' : '#4f8f3a'} roughness={0.9} />
          </mesh>
        )
      })}
    </group>
  )
}
