import { HALL } from '../../data/market.js'

// Floor, walls, the main walkway and the entrance arch.
export default function Hall() {
  const { width, length, entranceZ } = HALL
  const wallH = 6
  return (
    <group>
      {/* floor */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial color="#d6c3a5" />
      </mesh>
      {/* main walkway */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[5, length]} />
        <meshStandardMaterial color="#b98b5e" />
      </mesh>
      {/* side and back walls */}
      <mesh position={[-width / 2, wallH / 2, 0]}>
        <boxGeometry args={[0.3, wallH, length]} />
        <meshStandardMaterial color="#efe4d2" />
      </mesh>
      <mesh position={[width / 2, wallH / 2, 0]}>
        <boxGeometry args={[0.3, wallH, length]} />
        <meshStandardMaterial color="#efe4d2" />
      </mesh>
      <mesh position={[0, wallH / 2, -length / 2]}>
        <boxGeometry args={[width, wallH, 0.3]} />
        <meshStandardMaterial color="#e7d6bd" />
      </mesh>
      {/* entrance arch */}
      <group position={[0, 0, entranceZ - 1]}>
        <mesh position={[-3, 2.5, 0]} castShadow>
          <boxGeometry args={[0.6, 5, 0.6]} />
          <meshStandardMaterial color="#7c2d12" />
        </mesh>
        <mesh position={[3, 2.5, 0]} castShadow>
          <boxGeometry args={[0.6, 5, 0.6]} />
          <meshStandardMaterial color="#7c2d12" />
        </mesh>
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[7, 0.6, 0.6]} />
          <meshStandardMaterial color="#9a3412" />
        </mesh>
      </group>
    </group>
  )
}
