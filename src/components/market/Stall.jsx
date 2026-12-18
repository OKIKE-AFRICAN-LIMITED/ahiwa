import { Html } from '@react-three/drei'
import { useState } from 'react'

// One stall slot. An occupied slot shows the shop; an empty one shows
// that the spot can be booked.
export default function Stall({ slot, highlighted, onSelect }) {
  const [hovered, setHovered] = useState(false)
  const shop = slot.shop
  const color = shop?.color ?? '#9ca3af'
  const glow = hovered || highlighted

  const handleClick = (e) => {
    e.stopPropagation()
    if (e.delta > 6) return // the pointer was dragging to look around
    onSelect(slot)
  }

  return (
    <group position={[slot.x, 0, slot.z]} rotation-y={slot.rotationY}>
      <group
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* counter */}
        <mesh position={[0, 0.55, 0.9]} castShadow receiveShadow>
          <boxGeometry args={[4, 1.1, 0.8]} />
          <meshStandardMaterial color={shop ? '#8b5a2b' : '#a8a29e'} emissive={glow ? '#3a2410' : '#000'} />
        </mesh>
        {/* back wall of the stall */}
        <mesh position={[0, 1.6, -1]} castShadow>
          <boxGeometry args={[4, 3.2, 0.15]} />
          <meshStandardMaterial color={shop ? '#f5ebe0' : '#d6d3d1'} />
        </mesh>
        {/* posts */}
        {[-1.9, 1.9].map((x) => (
          <mesh key={x} position={[x, 1.6, 1.2]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 3.2, 8]} />
            <meshStandardMaterial color="#57534e" />
          </mesh>
        ))}
        {/* awning */}
        <mesh position={[0, 3.25, 0.15]} rotation-x={0.25} castShadow>
          <boxGeometry args={[4.4, 0.12, 2.8]} />
          <meshStandardMaterial color={color} emissive={glow ? color : '#000'} emissiveIntensity={0.25} />
        </mesh>
        {/* placeholder goods on the counter */}
        {shop &&
          [-1.2, 0, 1.2].map((x, i) => (
            <mesh key={x} position={[x, 1.3, 0.9]} castShadow>
              {i === 1 ? <sphereGeometry args={[0.25, 16, 16]} /> : <boxGeometry args={[0.5, 0.4, 0.4]} />}
              <meshStandardMaterial color={color} />
            </mesh>
          ))}
      </group>

      <Html position={[0, 3.9, 0.8]} center distanceFactor={12} zIndexRange={[10, 0]}>
        <div className={`stall-sign ${shop ? '' : 'stall-sign--free'}`}>
          {shop ? shop.name : slot.tier === 'premium' ? 'Premium spot' : 'Free spot'}
          <small>{shop ? shop.category : 'Available'}</small>
        </div>
      </Html>
    </group>
  )
}
