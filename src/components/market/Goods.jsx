// Simple low-poly goods laid out on a stall's counter and shelf,
// chosen by the shop's category, so each stall reads at a glance.
const FABRIC = ['#c2410c', '#15803d', '#7c3aed', '#f4c542', '#0369a1', '#be185d']

function Fashion({ color, wall }) {
  return (
    <group>
      {FABRIC.slice(0, 5).map((c, i) => (
        <mesh key={i} position={[-1.4 + i * 0.7, 1.28, 0.9]} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.6, 10]} />
          <meshStandardMaterial color={i === 2 ? color : c} />
        </mesh>
      ))}
      {/* clothes hanging on the back wall */}
      {wall && [-1.2, 0, 1.2].map((x, i) => (
        <mesh key={x} position={[x, 2.1, -0.88]}>
          <boxGeometry args={[0.8, 1.1, 0.05]} />
          <meshStandardMaterial color={FABRIC[(i + 3) % FABRIC.length]} />
        </mesh>
      ))}
    </group>
  )
}

function Food({ color }) {
  return (
    <group>
      {[-1.3, -0.45, 0.45, 1.3].map((x, i) => (
        <group key={x} position={[x, 1.1, 0.9]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.32, 0.22, 0.22, 12]} />
            <meshStandardMaterial color={i % 2 ? '#c9a46a' : '#e8e2d6'} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <sphereGeometry args={[0.26, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={['#e85d04', '#2d6a4f', '#ffba08', color][i]} />
          </mesh>
        </group>
      ))}
      {/* jars of palm wine / oil on the shelf */}
      {[-1.4, -0.9, -0.4, 0.4, 0.9, 1.4].map((x, i) => (
        <mesh key={x} position={[x, 1.55, -0.75]}>
          <cylinderGeometry args={[0.13, 0.13, 0.38, 8]} />
          <meshStandardMaterial color={i % 2 ? '#f5e9c8' : '#b5541e'} transparent opacity={0.9} />
        </mesh>
      ))}
    </group>
  )
}

function Art({ color, wall }) {
  return (
    <group>
      {wall && [-1.2, 0, 1.2].map((x, i) => (
        <group key={x} position={[x, 2.1, -0.85]}>
          <mesh>
            <boxGeometry args={[0.95, 0.75, 0.06]} />
            <meshStandardMaterial color="#5b3a1f" />
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <planeGeometry args={[0.8, 0.6]} />
            <meshStandardMaterial color={[color, '#f4c542', '#0f766e'][i]} />
          </mesh>
        </group>
      ))}
      {[-1, 0, 1].map((x) => (
        <mesh key={x} position={[x, 1.42, 0.9]} castShadow>
          <capsuleGeometry args={[0.16, 0.3, 4, 8]} />
          <meshStandardMaterial color="#6f4a2a" />
        </mesh>
      ))}
    </group>
  )
}

function Electronics({ color, wall }) {
  return (
    <group>
      {[-1.3, -0.65, 0, 0.65, 1.3].map((x, i) => (
        <mesh key={x} position={[x, 1.2, 0.9]} castShadow>
          <boxGeometry args={[0.38, 0.2, 0.28]} />
          <meshStandardMaterial color={i % 2 ? '#1f2937' : '#e5e7eb'} />
        </mesh>
      ))}
      {/* phone display board */}
      {wall && (
        <mesh position={[0, 2.1, -0.86]}>
          <boxGeometry args={[2.6, 1, 0.06]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
      )}
      {wall && [-0.9, -0.3, 0.3, 0.9].map((x) => (
        <mesh key={x} position={[x, 2.1, -0.82]}>
          <planeGeometry args={[0.3, 0.6]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
        </mesh>
      ))}
    </group>
  )
}

function Beauty({ color }) {
  return (
    <group>
      {[-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35].map((x, i) => (
        <mesh key={x} position={[x, 1.2, 0.9]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 0.2, 10]} />
          <meshStandardMaterial color={i % 2 ? '#f3e9d2' : color} />
        </mesh>
      ))}
      {[-1, 0, 1].map((x) => (
        <mesh key={x} position={[x, 1.55, -0.75]}>
          <boxGeometry args={[0.6, 0.18, 0.3]} />
          <meshStandardMaterial color="#3b2a20" />
        </mesh>
      ))}
    </group>
  )
}

function Books({ color }) {
  return (
    <group>
      {[-1.2, -0.4, 0.4, 1.2].map((x, i) => (
        <group key={x} position={[x, 1.1, 0.9]}>
          {[0, 1, 2].map((j) => (
            <mesh key={j} position={[0, 0.06 + j * 0.1, 0]} rotation-y={(j - 1) * 0.15} castShadow>
              <boxGeometry args={[0.45, 0.09, 0.32]} />
              <meshStandardMaterial color={FABRIC[(i + j) % FABRIC.length] ?? color} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function Home({ color }) {
  return (
    <group>
      {[-1.2, 0, 1.2].map((x, i) => (
        <mesh key={x} position={[x, 1.38, 0.9]} castShadow>
          <sphereGeometry args={[0.3, 12, 10]} />
          <meshStandardMaterial color={['#9a3412', color, '#78350f'][i]} />
        </mesh>
      ))}
      {/* woven mats rolled up */}
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 0.75, 1.45]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.18, 0.18, 0.9, 10]} />
          <meshStandardMaterial color="#d9b77c" />
        </mesh>
      ))}
    </group>
  )
}

function Crates({ color }) {
  return (
    <group>
      {[-1.1, 0, 1.1].map((x, i) => (
        <mesh key={x} position={[x, 1.3, 0.9]} castShadow>
          <boxGeometry args={[0.6, 0.4, 0.45]} />
          <meshStandardMaterial color={i === 1 ? color : '#a16207'} />
        </mesh>
      ))}
    </group>
  )
}

const BY_CATEGORY = {
  Fashion,
  'Food & Drinks': Food,
  'Art & Craft': Art,
  Electronics,
  Beauty,
  Books,
  Home,
}

// wall: also hang goods on the back wall. Off when the shop's own products
// are shown there instead.
export default function Goods({ category, color, wall = true }) {
  const Kind = BY_CATEGORY[category] ?? Crates
  return <Kind color={color} wall={wall} />
}
