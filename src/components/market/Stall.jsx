import { useMemo, useState } from 'react'
import Goods from './Goods.jsx'
import { awningTexture, signTexture, valanceTexture } from './textures.js'

const WOOD = '#7a4a24'
const WOOD_DARK = '#5b3a1f'

// One stall: a wooden frame with a striped awning and a painted signboard.
// An occupied stall shows its goods; an empty one shows that it can be booked.
export default function Stall({ slot, highlighted, onSelect }) {
  const [hovered, setHovered] = useState(false)
  const shop = slot.shop
  const premium = slot.tier === 'premium'
  const color = shop?.color ?? (premium ? '#a16207' : '#78716c')
  const glow = hovered || highlighted

  const awning = useMemo(() => awningTexture(color), [color])
  const valance = useMemo(() => valanceTexture(color), [color])
  const sign = useMemo(() => {
    if (shop) return signTexture(shop.name, shop.category, shop.color, { premium })
    if (premium) return signTexture('Premium spot', 'By the entrance · opens soon', '#a16207', { premium: true })
    return signTexture('Free stall', 'Tap to book this spot', '#78716c', { muted: true })
  }, [shop, premium])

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
        {/* raised concrete platform */}
        <mesh position={[0, 0.08, 0.1]} receiveShadow>
          <boxGeometry args={[4.6, 0.16, 3]} />
          <meshStandardMaterial color="#b8aa98" />
        </mesh>
        {/* counter with a cloth in the shop's colour */}
        <mesh position={[0, 0.55, 0.9]} castShadow receiveShadow>
          <boxGeometry args={[4, 0.95, 0.8]} />
          <meshStandardMaterial color={shop ? WOOD : '#a8a29e'} />
        </mesh>
        <mesh position={[0, 1.04, 0.9]}>
          <boxGeometry args={[4.08, 0.04, 0.88]} />
          <meshStandardMaterial color={color} emissive={glow ? color : '#000'} emissiveIntensity={glow ? 0.35 : 0} />
        </mesh>
        <mesh position={[0, 0.6, 1.31]}>
          <planeGeometry args={[4.05, 0.7]} />
          <meshStandardMaterial map={valance} transparent alphaTest={0.1} />
        </mesh>
        {/* back wall and shelf */}
        <mesh position={[0, 1.6, -1]} castShadow receiveShadow>
          <boxGeometry args={[4, 3.2, 0.12]} />
          <meshStandardMaterial color={shop ? '#efe2c8' : '#d6d3d1'} />
        </mesh>
        <mesh position={[0, 1.33, -0.75]}>
          <boxGeometry args={[3.8, 0.06, 0.45]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
        {/* posts */}
        {[-1.95, 1.95].map((x) =>
          [-0.95, 1.3].map((z) => (
            <mesh key={`${x}${z}`} position={[x, 1.65, z]} castShadow>
              <boxGeometry args={[0.12, 3.3, 0.12]} />
              <meshStandardMaterial color={WOOD_DARK} />
            </mesh>
          )),
        )}
        {/* striped awning, sloping out over the counter */}
        <mesh position={[0, 3.35, 0.35]} rotation-x={-Math.PI / 2 + 0.28} castShadow>
          <planeGeometry args={[4.5, 3]} />
          <meshStandardMaterial
            map={awning}
            side={2}
            emissive={glow ? color : '#000'}
            emissiveIntensity={glow ? 0.2 : 0}
          />
        </mesh>
        <mesh position={[0, 2.67, 1.8]}>
          <planeGeometry args={[4.5, 0.55]} />
          <meshStandardMaterial map={valance} transparent alphaTest={0.1} side={2} />
        </mesh>
        {/* signboard on top */}
        {[-1.4, 1.4].map((x) => (
          <mesh key={x} position={[x, 3.6, -0.62]}>
            <boxGeometry args={[0.08, 0.8, 0.08]} />
            <meshStandardMaterial color={WOOD_DARK} />
          </mesh>
        ))}
        <mesh position={[0, 4.3, -0.6]}>
          <boxGeometry args={[3.4, 1.1, 0.08]} />
          <meshStandardMaterial color={WOOD_DARK} />
        </mesh>
        <mesh position={[0, 4.3, -0.555]}>
          <planeGeometry args={[3.3, 1.03]} />
          <meshStandardMaterial map={sign} />
        </mesh>

        {shop ? (
          <Goods category={shop.category} color={shop.color} />
        ) : (
          /* an empty stall: a stool and a folded table */
          <group>
            <mesh position={[0.9, 0.45, -0.2]}>
              <cylinderGeometry args={[0.25, 0.25, 0.08, 10]} />
              <meshStandardMaterial color="#a16207" />
            </mesh>
            <mesh position={[0.9, 0.23, -0.2]}>
              <cylinderGeometry args={[0.05, 0.05, 0.45, 6]} />
              <meshStandardMaterial color="#57534e" />
            </mesh>
          </group>
        )}
      </group>

      {/* glow ring on the ground when the shopper is close */}
      {glow && (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 2.4]}>
          <ringGeometry args={[0.7, 0.95, 32]} />
          <meshBasicMaterial color={premium ? '#f4c542' : '#fff4d6'} transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  )
}
