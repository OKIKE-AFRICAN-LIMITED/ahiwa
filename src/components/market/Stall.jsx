import { useMemo, useState } from 'react'
import * as THREE from 'three'
import Goods from './Goods.jsx'
import StallFront from './StallFront.jsx'
import { glow as glowRef } from './glow.js'
import { useSurface } from './surfaces.js'
import { fabricTexture, plankSignTexture, productCardTexture, valanceTexture, woodTexture } from './textures.js'
import { formatPrice } from '../../lib/store.js'

// Stall layout, in metres, facing +z (the walkway). It stays inside the space
// the player's collision expects: about 4.6 m wide and from z -1.4 to 1.9.
const W = 4.2 // between the outer faces of the posts
const POST_X = W / 2 - 0.07
const BACK_Z = -1.05
const FRONT_Z = 1.45
const BACK_TOP = 3.1
const FRONT_TOP = 2.7

// The awning cloth sags a little between the posts and ripples at the edge,
// so it reads as fabric rather than a flat board. Every stall shares one shape.
let awningGeometry = null
function getAwningGeometry() {
  if (awningGeometry) return awningGeometry
  const width = 4.7
  const depth = 3.2
  const g = new THREE.PlaneGeometry(width, depth, 18, 8)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const across = 1 - ((2 * x) / width) ** 2 // 0 at the posts, 1 in the middle
    const along = 1 - ((2 * y) / depth) ** 2 // sags most halfway front to back
    const sag = 0.16 * across * (0.45 + 0.55 * along)
    const ripple = Math.sin(x * 5.2) * 0.025 * (1 - along)
    pos.setZ(i, -sag + ripple)
  }
  g.computeVertexNormals()
  awningGeometry = g
  return g
}

function Post({ x, z, height, wood }) {
  return (
    <mesh position={[x, 0.16 + height / 2, z]} castShadow>
      <boxGeometry args={[0.14, height, 0.14]} />
      <meshStandardMaterial {...wood} />
    </mesh>
  )
}

// The shop's own products on the back wall: the seller's photo, or the name,
// with the price underneath, in small wooden frames.
function ShelfProducts({ shop, detail }) {
  const max = detail ? 6 : 3
  const products = shop.products.slice(0, max)
  const size = detail ? 256 : 160
  const cards = useMemo(
    () =>
      products.map((p) => ({
        id: p.id,
        tex: productCardTexture(p, formatPrice(p.price, shop.currency), shop.color, size),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shop, size, max],
  )
  const frame = useMemo(() => woodTexture('dark', 2), [])
  const twoRows = cards.length > 3
  const perRow = twoRows ? Math.ceil(cards.length / 2) : cards.length
  const cw = 0.48
  const ch = 0.6
  const gap = 0.34

  return (
    <group>
      {cards.map((c, i) => {
        const row = twoRows ? Math.floor(i / perRow) : 0
        const col = twoRows ? i % perRow : i
        const inRow = twoRows ? (row === 0 ? perRow : cards.length - perRow) : cards.length
        const x = (col - (inRow - 1) / 2) * (cw + gap)
        const y = twoRows ? (row === 0 ? 2.6 : 1.95) : 2.25
        return (
          <group key={c.id} position={[x, y, BACK_Z + 0.1]}>
            <mesh>
              <boxGeometry args={[cw + 0.06, ch + 0.06, 0.03]} />
              <meshStandardMaterial map={frame} />
            </mesh>
            <mesh position={[0, 0, 0.017]}>
              <planeGeometry args={[cw, ch]} />
              <meshStandardMaterial map={c.tex} roughness={0.9} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

// One stall: a wooden frame with plank walls, a sagging striped cloth awning,
// a painted signboard with the shop's name, and its products on show.
export default function Stall({ slot, highlighted, onSelect, detail = true }) {
  const [hovered, setHovered] = useState(false)
  const shop = slot.shop
  const premium = slot.tier === 'premium'
  const color = shop?.color ?? (premium ? '#a16207' : '#78716c')
  const glow = hovered || highlighted
  const hasProducts = (shop?.products?.length ?? 0) > 0

  // real wood: rough posts and beams, weathered planks, a worn counter top
  const postWood = useSurface('rough-wood', 1, 2)
  const wallWood = useSurface('planks', 2, 1)
  const counterWood = useSurface('worn-wood', 2, 1)
  const linen = useSurface('linen', 3, 3) // the cloth's weave, on strong devices
  const awning = useMemo(() => fabricTexture(color), [color])
  const valance = useMemo(() => valanceTexture(color), [color])
  const sign = useMemo(() => {
    if (shop) return plankSignTexture(shop.name, shop.category, shop.color, { premium })
    if (premium) return plankSignTexture('Premium spot', 'By the entrance · opens soon', '#a16207', { premium: true })
    return plankSignTexture('Free stall', 'Tap to book this spot', '#78716c', { muted: true })
  }, [shop, premium])

  const handleClick = (e) => {
    e.stopPropagation()
    if (e.delta > 6) return // the pointer was dragging to look around
    onSelect(slot)
  }

  const slope = Math.atan2(BACK_TOP - FRONT_TOP, FRONT_Z - BACK_Z)
  const sideBeamLen = Math.hypot(BACK_TOP - FRONT_TOP, FRONT_Z - BACK_Z)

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

        {/* frame: four posts, beams along the top */}
        <Post x={-POST_X} z={BACK_Z} height={BACK_TOP - 0.16} wood={postWood} />
        <Post x={POST_X} z={BACK_Z} height={BACK_TOP - 0.16} wood={postWood} />
        <Post x={-POST_X} z={FRONT_Z} height={FRONT_TOP - 0.16} wood={postWood} />
        <Post x={POST_X} z={FRONT_Z} height={FRONT_TOP - 0.16} wood={postWood} />
        <mesh position={[0, FRONT_TOP, FRONT_Z]} castShadow>
          <boxGeometry args={[W, 0.14, 0.14]} />
          <meshStandardMaterial {...postWood} />
        </mesh>
        <mesh position={[0, BACK_TOP, BACK_Z]}>
          <boxGeometry args={[W, 0.14, 0.14]} />
          <meshStandardMaterial {...postWood} />
        </mesh>
        {[-POST_X, POST_X].map((x) => (
          <mesh
            key={x}
            position={[x, (BACK_TOP + FRONT_TOP) / 2, (BACK_Z + FRONT_Z) / 2]}
            rotation-x={slope}
          >
            <boxGeometry args={[0.12, 0.12, sideBeamLen]} />
            <meshStandardMaterial {...postWood} />
          </mesh>
        ))}

        {/* plank back wall */}
        <mesh position={[0, 1.62, BACK_Z + 0.02]} castShadow receiveShadow>
          <boxGeometry args={[W - 0.16, 2.92, 0.08]} />
          <meshStandardMaterial {...wallWood} color={shop ? '#ffffff' : '#d8cfc4'} />
        </mesh>
        {/* low plank side walls */}
        {detail &&
          [-POST_X, POST_X].map((x) => (
            <mesh key={x} position={[x, 0.72, (BACK_Z + 0.5) / 2]} castShadow>
              <boxGeometry args={[0.06, 1.12, 0.5 - BACK_Z]} />
              <meshStandardMaterial {...wallWood} color={shop ? '#ffffff' : '#d8cfc4'} />
            </mesh>
          ))}
        {/* shelf for the goods kept behind the counter */}
        <mesh position={[0, 1.33, -0.75]} castShadow>
          <boxGeometry args={[W - 0.3, 0.06, 0.45]} />
          <meshStandardMaterial {...postWood} />
        </mesh>
        {detail &&
          [-1.6, 1.6].map((x) => (
            <mesh key={x} position={[x, 1.2, -0.86]} rotation-x={Math.PI / 4}>
              <boxGeometry args={[0.06, 0.06, 0.3]} />
              <meshStandardMaterial {...postWood} />
            </mesh>
          ))}

        {/* plank counter with a cloth in the shop's colour */}
        <mesh position={[0, 0.55, 0.9]} castShadow receiveShadow>
          <boxGeometry args={[4, 0.95, 0.8]} />
          <meshStandardMaterial {...counterWood} color={shop ? '#ffffff' : '#d6d0c8'} />
        </mesh>
        <mesh position={[0, 1.035, 0.9]}>
          <boxGeometry args={[4.12, 0.05, 0.9]} />
          <meshStandardMaterial {...postWood} />
        </mesh>
        <mesh position={[0, 1.065, 0.95]}>
          <boxGeometry args={[3.6, 0.012, 0.6]} />
          <meshStandardMaterial color={color} emissive={glow ? color : '#000'} emissiveIntensity={glow ? 0.35 : 0} />
        </mesh>
        <mesh position={[0, 0.7, 1.31]}>
          <planeGeometry args={[4.02, 0.6]} />
          <meshStandardMaterial map={valance} transparent alphaTest={0.1} />
        </mesh>

        {/* sagging cloth awning, sloping down toward the walkway */}
        <mesh
          geometry={getAwningGeometry()}
          position={[0, (BACK_TOP + FRONT_TOP) / 2 + 0.1, (BACK_Z + FRONT_Z) / 2 + 0.14]}
          rotation-x={-Math.PI / 2 + slope}
          castShadow
        >
          <meshStandardMaterial
            map={awning}
            {...linen}
            side={THREE.DoubleSide}
            roughness={0.95}
            emissive={glow ? color : '#000'}
            emissiveIntensity={glow ? 0.18 : 0}
          />
        </mesh>
        <mesh position={[0, FRONT_TOP - 0.08, FRONT_Z + 0.42]}>
          <planeGeometry args={[4.7, 0.5]} />
          <meshStandardMaterial map={valance} transparent alphaTest={0.1} side={THREE.DoubleSide} />
        </mesh>

        {/* painted signboard on the front beam */}
        {[-1.5, 1.5].map((x) => (
          <mesh key={x} position={[x, FRONT_TOP + 0.45, FRONT_Z + 0.02]}>
            <boxGeometry args={[0.09, 0.9, 0.09]} />
            <meshStandardMaterial {...postWood} />
          </mesh>
        ))}
        <mesh position={[0, FRONT_TOP + 0.6, FRONT_Z + 0.08]} castShadow>
          <boxGeometry args={[3.7, 0.92, 0.07]} />
          <meshStandardMaterial {...postWood} />
        </mesh>
        <mesh position={[0, FRONT_TOP + 0.6, FRONT_Z + 0.12]}>
          <planeGeometry args={[3.54, 0.82]} />
          <meshStandardMaterial ref={glowRef} map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.06} roughness={0.85} />
        </mesh>

        {/* a bare bulb hanging under the awning */}
        {detail && (
          <group position={[0, 2.55, 0.25]}>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.4, 4]} />
              <meshBasicMaterial color="#222" />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.07, 10, 8]} />
              <meshStandardMaterial color="#fff4cc" emissive="#ffd27a" emissiveIntensity={1.4} />
            </mesh>
          </group>
        )}

        {shop ? (
          <>
            <Goods category={shop.category} color={shop.color} wall={!hasProducts} />
            <StallFront category={shop.category} color={shop.color} detail={detail} />
            {hasProducts && <ShelfProducts shop={shop} detail={detail} />}
          </>
        ) : (
          /* an empty stall: a stool waiting for a seller */
          <group>
            <mesh position={[0.9, 0.61, -0.2]}>
              <cylinderGeometry args={[0.25, 0.25, 0.08, 10]} />
              <meshStandardMaterial {...counterWood} />
            </mesh>
            {[-0.15, 0.15].map((dx) => (
              <mesh key={dx} position={[0.9 + dx, 0.38, -0.2]}>
                <boxGeometry args={[0.05, 0.45, 0.05]} />
                <meshStandardMaterial {...postWood} />
              </mesh>
            ))}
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
