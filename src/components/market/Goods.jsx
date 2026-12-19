import { MODELS, useModelObjects } from './models.js'

// Goods on a stall's counter, shelf and back wall, modelled in Blender and
// chosen by the shop's category, so each stall reads at a glance: rolls of
// fabric and shirts, baskets of produce and bottles of oil, carvings and
// paintings, phones and radios, jars and perfume, books, clay pots and mats.
const FABRIC = ['#c2410c', '#15803d', '#7c3aed', '#f4c542', '#0369a1', '#be185d']
const PRODUCE = ['#e85d04', '#2d6a4f', '#ffba08', '#d62828']
const COUNTER = 1.07 // top of the counter cloth
const SHELF = 1.36 // top of the back shelf
const WALL_Z = -0.95 // just in front of the back wall

// Each part's look; a stall can recolour the parts named in `colors`.
const LOOK = {
  fabric: { roughness: 0.95 },
  cardboard: { color: '#b08a5a' },
  cloth: { roughness: 0.95 },
  hanger: { color: '#3b2a20' },
  basket: { color: '#c9a46a', roughness: 0.95 },
  produce: { roughness: 0.6 },
  bottle: { color: '#b5541e', roughness: 0.2, transparent: true, opacity: 0.92 },
  cap: { color: '#1f2937' },
  carving: { color: '#6f4a2a', roughness: 0.7 },
  frame: { color: '#5b3a1f' },
  canvas: { color: '#0f766e', roughness: 0.9 },
  paint: { color: '#f4c542' },
  paint2: { color: '#c2410c' },
  device: { color: '#1f2937', roughness: 0.4, metalness: 0.3 },
  screen: { color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 0.35 },
  grille: { color: '#9ca3af', metalness: 0.5, roughness: 0.5 },
  jar: { color: '#f3e9d2', roughness: 0.3 },
  lid: { color: '#be185d' },
  glass: { color: '#f9a8d4', roughness: 0.1, transparent: true, opacity: 0.85 },
  gold: { color: '#c9a227', metalness: 0.9, roughness: 0.3 },
  cover: { color: '#1e3a8a' },
  pages: { color: '#f5ecd7' },
  clay: { color: '#9a3412', roughness: 0.85 },
  weave: { color: '#d9b77c', roughness: 0.95 },
  weave2: { color: '#9a3412' },
  crate: { color: '#b98a55', roughness: 0.9 },
  slat: { color: '#8a6038' },
}

function Item({ items, name, position, rotation = 0, scale = 1, colors = {}, shadow = true }) {
  const parts = items[name] ?? []
  return (
    <group position={position} rotation-y={rotation} scale={scale}>
      {parts.map((p) => (
        <mesh key={p.key} geometry={p.geometry} castShadow={shadow}>
          <meshStandardMaterial {...LOOK[p.material]} {...(colors[p.material] ? { color: colors[p.material] } : {})} />
        </mesh>
      ))}
    </group>
  )
}

function Fashion({ items, color, wall }) {
  return (
    <group>
      {FABRIC.slice(0, 5).map((c, i) => (
        <Item key={i} items={items} name="fabric_bolt" position={[-1.4 + i * 0.7, COUNTER, 0.9]} colors={{ fabric: i === 2 ? color : c }} />
      ))}
      {wall &&
        [-1.2, 0, 1.2].map((x, i) => (
          <Item key={x} items={items} name="shirt" position={[x, 2.75, WALL_Z]} scale={1.3} colors={{ cloth: FABRIC[(i + 3) % FABRIC.length] }} shadow={false} />
        ))}
    </group>
  )
}

function Food({ items, color }) {
  return (
    <group>
      {[-1.3, -0.45, 0.45, 1.3].map((x, i) => (
        <group key={x}>
          <Item items={items} name="basket" position={[x, COUNTER, 0.9]} scale={1.05} />
          <Item items={items} name="produce" position={[x, COUNTER, 0.9]} scale={1.05} colors={{ produce: i === 3 ? color : PRODUCE[i] }} />
        </group>
      ))}
      {[-1.4, -0.9, -0.4, 0.4, 0.9, 1.4].map((x, i) => (
        <Item key={x} items={items} name="bottle" position={[x, SHELF, -0.75]} colors={i % 2 ? { bottle: '#f5e9c8' } : {}} shadow={false} />
      ))}
    </group>
  )
}

function Art({ items, color, wall }) {
  return (
    <group>
      {wall &&
        [-1.2, 0, 1.2].map((x, i) => (
          <Item key={x} items={items} name="picture" position={[x, 2.1, WALL_Z]} colors={{ canvas: [color, '#0f766e', '#1e3a8a'][i] }} shadow={false} />
        ))}
      {[-1, 0, 1].map((x, i) => (
        <Item key={x} items={items} name="carving" position={[x, COUNTER, 0.9]} scale={1.1 - (i % 2) * 0.2} />
      ))}
    </group>
  )
}

function Electronics({ items, color, wall }) {
  return (
    <group>
      {[-1.25, 0.05, 1.25].map((x) => (
        <Item key={x} items={items} name="radio" position={[x, COUNTER, 0.95]} />
      ))}
      {[-0.6, -0.45, 0.6, 0.75].map((x) => (
        <Item key={x} items={items} name="phone" position={[x, COUNTER, 0.8]} colors={{ screen: color }} />
      ))}
      {wall && (
        <mesh position={[0, 2.1, -0.96]}>
          <boxGeometry args={[2.6, 1, 0.06]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
      )}
      {wall &&
        [-0.9, -0.3, 0.3, 0.9].map((x) => (
          <Item key={x} items={items} name="phone" position={[x, 1.82, -0.9]} scale={2.2} colors={{ screen: color }} shadow={false} />
        ))}
    </group>
  )
}

function Beauty({ items, color }) {
  return (
    <group>
      {[-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35].map((x, i) =>
        i % 2 ? (
          <Item key={x} items={items} name="perfume" position={[x, COUNTER, 0.9]} scale={1.2} />
        ) : (
          <Item key={x} items={items} name="jar" position={[x, COUNTER, 0.9]} scale={1.4} colors={{ lid: color }} />
        ),
      )}
      {[-1.2, -0.8, -0.4, 0.4, 0.8, 1.2].map((x, i) => (
        <Item key={x} items={items} name="jar" position={[x, SHELF, -0.75]} colors={{ lid: i % 2 ? '#f4c542' : color }} shadow={false} />
      ))}
    </group>
  )
}

function Books({ items, color }) {
  return (
    <group>
      {[-1.2, -0.4, 0.4, 1.2].map((x, i) => (
        <group key={x} position={[x, COUNTER, 0.9]}>
          {[0, 1, 2].map((j) => (
            <Item key={j} items={items} name="book" position={[0, j * 0.05, 0]} rotation={(j - 1) * 0.15} scale={1.3} colors={{ cover: j === 1 && i === 1 ? color : FABRIC[(i + j) % FABRIC.length] }} />
          ))}
        </group>
      ))}
    </group>
  )
}

function Home({ items, color }) {
  return (
    <group>
      {[-1.2, 0, 1.2].map((x, i) => (
        <Item key={x} items={items} name="pot" position={[x, COUNTER, 0.9]} scale={0.95} colors={{ clay: ['#9a3412', color, '#78350f'][i] }} />
      ))}
      {[-0.8, 0.8].map((x) => (
        <Item key={x} items={items} name="mat" position={[x, 0.16, 1.47]} rotation={0} />
      ))}
    </group>
  )
}

function Crates({ items, color }) {
  return (
    <group>
      {[-1.1, 0, 1.1].map((x, i) => (
        <Item key={x} items={items} name="crate" position={[x, COUNTER, 0.9]} colors={i === 1 ? { crate: color } : {}} />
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
  const items = useModelObjects(MODELS.goods)
  const Kind = BY_CATEGORY[category] ?? Crates
  return <Kind items={items} color={color} wall={wall} />
}
