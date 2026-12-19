import * as THREE from 'three'

// Goods set out on the ground in front of a stall, the way traders spread
// their wares toward the walkway: basins of tomatoes and pepper, sacks of
// grain, stacked yams, a rail of Ankara, carvings, speakers. Local space is the
// stall's own: x along the stall front, +z towards the walkway.
const FABRIC = ['#c2410c', '#15803d', '#7c3aed', '#f4c542', '#0369a1', '#be185d', '#0f766e']
const BASIN = ['#dc2626', '#2563eb', '#16a34a', '#f59e0b']

// An enamel or plastic basin, open at the top, heaped with produce.
function Basin({ x, z, y = 0, color, heap, r = 0.32 }) {
  return (
    <group position={[x, y, z]}>
      <mesh castShadow>
        <cylinderGeometry args={[r, r * 0.7, 0.2, 14, 1, true]} />
        <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.45} />
      </mesh>
      <mesh position={[0, -0.09, 0]}>
        <cylinderGeometry args={[r * 0.7, r * 0.7, 0.02, 14]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      {heap && (
        <mesh position={[0, 0.06, 0]}>
          <sphereGeometry args={[r * 0.9, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={heap} roughness={0.75} />
        </mesh>
      )}
    </group>
  )
}

// An open sack with its top rolled down, full of grain or garri.
function Sack({ x, z, fill = '#efe3c2', cloth = '#d9c7a0' }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.27, 0.6, 12]} />
        <meshStandardMaterial color={cloth} roughness={1} />
      </mesh>
      <mesh position={[0, 0.6, 0]}>
        <torusGeometry args={[0.24, 0.05, 6, 14]} />
        <meshStandardMaterial color={cloth} roughness={1} />
      </mesh>
      <mesh position={[0, 0.6, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.22, 14]} />
        <meshStandardMaterial color={fill} roughness={1} />
      </mesh>
    </group>
  )
}

// Yam tubers stacked in a small pyramid.
function Yams({ x, z }) {
  const tubers = []
  const rows = [3, 2, 1]
  rows.forEach((n, row) => {
    for (let i = 0; i < n; i++) {
      tubers.push([(i - (n - 1) / 2) * 0.24, 0.1 + row * 0.16, (row % 2) * 0.04])
    }
  })
  return (
    <group position={[x, 0, z]}>
      {tubers.map(([tx, ty, tz], i) => (
        <mesh key={i} position={[tx, ty, tz]} rotation-x={Math.PI / 2} rotation-z={0.15 * (i % 2 ? 1 : -1)} castShadow>
          <capsuleGeometry args={[0.08, 0.38, 3, 8]} />
          <meshStandardMaterial color={i % 2 ? '#6b4a2b' : '#7a5533'} roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

function LowTable({ x, z, w = 1.1, children }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.05, 0.6]} />
        <meshStandardMaterial color="#8b5a2b" />
      </mesh>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
        <mesh key={i} position={[(sx * (w - 0.1)) / 2, 0.2, sz * 0.25]}>
          <boxGeometry args={[0.05, 0.4, 0.05]} />
          <meshStandardMaterial color="#6b4423" />
        </mesh>
      ))}
      <group position={[0, 0.45, 0]}>{children}</group>
    </group>
  )
}

function FoodFront({ detail }) {
  return (
    <group>
      <Basin x={-1.45} z={2.1} y={0.1} color={BASIN[0]} heap="#d62828" />
      <Basin x={-0.75} z={2.25} y={0.1} color={BASIN[1]} heap="#e85d04" />
      {detail && <Basin x={-0.05} z={2.1} y={0.1} color="#f8f3e6" heap="#2d6a4f" />}
      <Sack x={0.8} z={2.05} />
      {detail && <Sack x={1.35} z={2.3} fill="#c08552" cloth="#cbb48a" />}
      {detail && <Yams x={1.75} z={1.95} />}
    </group>
  )
}

function FashionFront({ color, detail }) {
  const hang = [color, ...FABRIC].slice(0, detail ? 5 : 3)
  return (
    <group>
      {/* clothes rail with Ankara gowns and shirts */}
      {[-1.9, -0.1].map((x) => (
        <mesh key={x} position={[x, 0.85, 2.15]}>
          <cylinderGeometry args={[0.025, 0.025, 1.7, 6]} />
          <meshStandardMaterial color="#a8a29e" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[-1, 1.68, 2.15]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.02, 0.02, 1.85, 6]} />
        <meshStandardMaterial color="#a8a29e" metalness={0.4} roughness={0.4} />
      </mesh>
      {hang.map((c, i) => (
        <mesh key={i} position={[-1.7 + i * (1.4 / Math.max(1, hang.length - 1)), 1.2, 2.15]} castShadow>
          <boxGeometry args={[0.32, 0.9, 0.05]} />
          <meshStandardMaterial color={c} roughness={0.9} />
        </mesh>
      ))}
      {/* folded fabric piled on a table */}
      <LowTable x={1.15} z={2.1} w={1.2}>
        {[0, 1, 2, 3].map((j) => (
          <mesh key={j} position={[-0.25 + (j % 2) * 0.5, 0.05 + Math.floor(j / 2) * 0.1, 0]} castShadow>
            <boxGeometry args={[0.42, 0.09, 0.4]} />
            <meshStandardMaterial color={FABRIC[(j + 2) % FABRIC.length]} />
          </mesh>
        ))}
      </LowTable>
    </group>
  )
}

function ArtFront({ color, detail }) {
  return (
    <group>
      {/* carved stools */}
      {[-1.6, -0.9].map((x, i) => (
        <group key={x} position={[x, 0, 2.15]}>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.24, 0.28, 10]} />
            <meshStandardMaterial color={i ? '#5b3a1f' : '#7a4a25'} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <cylinderGeometry args={[0.26, 0.2, 0.08, 10]} />
            <meshStandardMaterial color="#4a2e17" />
          </mesh>
        </group>
      ))}
      {/* a drum */}
      <group position={[0, 0, 2.2]}>
        <mesh position={[0, 0.35, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.16, 0.7, 12]} />
          <meshStandardMaterial color="#6f4a2a" />
        </mesh>
        <mesh position={[0, 0.71, 0]}>
          <cylinderGeometry args={[0.23, 0.23, 0.02, 12]} />
          <meshStandardMaterial color="#e7d7b8" />
        </mesh>
      </group>
      {/* a painting on an easel */}
      {detail && (
        <group position={[1.3, 0, 2.15]} rotation-x={-0.12}>
          {[-0.35, 0.35].map((x) => (
            <mesh key={x} position={[x, 0.7, 0]}>
              <boxGeometry args={[0.05, 1.4, 0.05]} />
              <meshStandardMaterial color="#5b3a1f" />
            </mesh>
          ))}
          <mesh position={[0, 1, 0.04]} castShadow>
            <boxGeometry args={[0.9, 0.7, 0.04]} />
            <meshStandardMaterial color="#3b2416" />
          </mesh>
          <mesh position={[0, 1, 0.065]}>
            <planeGeometry args={[0.78, 0.58]} />
            <meshStandardMaterial color={color} />
          </mesh>
        </group>
      )}
    </group>
  )
}

function ElectronicsFront({ detail }) {
  return (
    <group>
      {/* stacked speaker boxes */}
      {[0, 1].map((j) => (
        <group key={j} position={[-1.5, 0.3 + j * 0.6, 2.05]}>
          <mesh castShadow>
            <boxGeometry args={[0.5, 0.58, 0.45]} />
            <meshStandardMaterial color="#111827" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.23]}>
            <circleGeometry args={[0.17, 16]} />
            <meshStandardMaterial color="#374151" />
          </mesh>
        </group>
      ))}
      {/* glass showcase with phones */}
      <group position={[0.6, 0, 2.1]}>
        <mesh position={[0, 0.35, 0]} castShadow>
          <boxGeometry args={[1.4, 0.7, 0.55]} />
          <meshStandardMaterial color="#9ca3af" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[1.4, 0.3, 0.55]} />
          <meshStandardMaterial color="#bfe3ff" transparent opacity={0.35} roughness={0.1} />
        </mesh>
        {detail &&
          [-0.45, -0.15, 0.15, 0.45].map((x, i) => (
            <mesh key={x} position={[x, 0.72, 0]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[0.14, 0.26]} />
              <meshStandardMaterial color={['#111827', '#e5e7eb', '#1e3a8a', '#111827'][i]} />
            </mesh>
          ))}
      </group>
    </group>
  )
}

function BeautyFront({ color, detail }) {
  return (
    <group>
      <LowTable x={-0.9} z={2.1} w={1.4}>
        {[-0.5, -0.25, 0, 0.25, 0.5].map((x, i) => (
          <mesh key={x} position={[x, 0.08, i % 2 ? 0.1 : -0.1]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.16, 10]} />
            <meshStandardMaterial color={i % 2 ? '#f3e9d2' : color} />
          </mesh>
        ))}
      </LowTable>
      {/* a woven basket of black soap balls */}
      <group position={[0.9, 0, 2.15]}>
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.24, 0.34, 14, 1, true]} />
          <meshStandardMaterial color="#c8a16a" side={THREE.DoubleSide} roughness={1} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <sphereGeometry args={[0.28, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#2b2118" roughness={0.9} />
        </mesh>
      </group>
      {detail && <Basin x={1.65} z={2.0} y={0.1} color={BASIN[3]} heap="#f3e9d2" r={0.26} />}
    </group>
  )
}

function DefaultFront({ color }) {
  return (
    <group>
      {[-1.3, -0.5].map((x, i) => (
        <mesh key={x} position={[x, 0.2, 2.1]} castShadow>
          <boxGeometry args={[0.6, 0.4, 0.45]} />
          <meshStandardMaterial color={i ? color : '#a16207'} />
        </mesh>
      ))}
      <Basin x={0.6} z={2.15} y={0.1} color={BASIN[1]} heap="#e9d8a6" />
    </group>
  )
}

const BY_CATEGORY = {
  'Food & Drinks': FoodFront,
  Fashion: FashionFront,
  'Art & Craft': ArtFront,
  Electronics: ElectronicsFront,
  Beauty: BeautyFront,
}

export default function StallFront({ category, color, detail = true }) {
  const Kind = BY_CATEGORY[category] ?? DefaultFront
  return (
    <group>
      <Kind color={color} detail={detail} />
      {/* a woven mat on the ground under the display */}
      {detail && (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 2.15]} receiveShadow>
          <planeGeometry args={[4.3, 0.95]} />
          <meshStandardMaterial color="#cdb48a" roughness={1} />
        </mesh>
      )}
    </group>
  )
}
