import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { BOLLARDS, HALL, LAMPS, PAVING, SQUARE, UMBRELLAS, outsideDistance } from '../../data/market.js'
import { glow, nightOnly } from './glow.js'
import { MODELS, useModelParts } from './models.js'
import { useSurface } from './surfaces.js'
import { blobTexture, buildingTexture, lightPoolTexture } from './textures.js'

// Everything around the market itself: street lamps along the walkways and
// a town of painted houses beyond the fences. Both are instanced, so the
// whole town costs a handful of draw calls, on phones too.
export default function Surroundings({ decor = true }) {
  return (
    <group>
      <Town dense={decor} />
      <Lamps />
    </group>
  )
}

function seeded(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

const PAINT = ['#f1e4c8', '#e9c46a', '#f4a261', '#e07a5f', '#cdeac0', '#a8dadc', '#f6f1e9', '#e5989b', '#d4a373', '#bde0fe']

// Houses on a loose grid around the market, leaving the road to the gate clear.
function makeTown(dense) {
  const rand = seeded(7)
  const list = []
  const step = dense ? 8 : 10
  for (let gx = -100; gx <= 112; gx += step) {
    for (let gz = -96; gz <= 72; gz += step) {
      const x = gx + (rand() - 0.5) * 3
      const z = gz + (rand() - 0.5) * 3
      const d = outsideDistance(x, z)
      if (d < 10 || d > 34) continue
      if (Math.abs(x) < 9 && z > HALL.entranceZ) continue // the road to the gate
      const storeys = rand() < 0.55 ? 1 : rand() < 0.75 ? 2 : 3
      list.push({
        x,
        z,
        w: 4.5 + rand() * 3,
        d: 4.5 + rand() * 3,
        h: storeys * 3 + 0.4,
        ry: (rand() < 0.5 ? 0 : Math.PI / 2) + (rand() - 0.5) * 0.12,
        color: PAINT[Math.floor(rand() * PAINT.length)],
        zinc: storeys === 1 || rand() < 0.4, // pitched zinc roof, or flat with a water tank
      })
    }
  }
  return list
}

const m4 = new THREE.Matrix4()
const q = new THREE.Quaternion()
const v = new THREE.Vector3()
const s = new THREE.Vector3()
const Y = new THREE.Vector3(0, 1, 0)

function Town({ dense }) {
  const houses = useMemo(() => makeTown(dense), [dense])
  const pitched = houses.filter((h) => h.zinc)
  const flat = houses.filter((h) => !h.zinc)
  const walls = useRef()
  const roofs = useRef()
  const tanks = useRef()
  const parapets = useRef()
  const wallTex = useMemo(() => buildingTexture(), [])
  const zinc = useSurface('zinc', 2, 2) // real rusty corrugated iron
  const roofGeo = useMemo(() => {
    // a four-sided hip roof: a cone with four segments, turned to line up with the walls
    const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1)
    g.rotateY(Math.PI / 4)
    g.translate(0, 0.5, 0)
    return g
  }, [])

  useLayoutEffect(() => {
    const c = new THREE.Color()
    houses.forEach((h, i) => {
      q.setFromAxisAngle(Y, h.ry)
      walls.current.setMatrixAt(i, m4.compose(v.set(h.x, h.h / 2, h.z), q, s.set(h.w, h.h, h.d)))
      walls.current.setColorAt(i, c.set(h.color))
    })
    walls.current.instanceMatrix.needsUpdate = true
    if (walls.current.instanceColor) walls.current.instanceColor.needsUpdate = true

    pitched.forEach((h, i) => {
      q.setFromAxisAngle(Y, h.ry)
      roofs.current.setMatrixAt(i, m4.compose(v.set(h.x, h.h, h.z), q, s.set(h.w * 1.12, 1.6, h.d * 1.12)))
    })
    roofs.current.instanceMatrix.needsUpdate = true

    flat.forEach((h, i) => {
      q.setFromAxisAngle(Y, h.ry)
      parapets.current.setMatrixAt(i, m4.compose(v.set(h.x, h.h + 0.15, h.z), q, s.set(h.w + 0.2, 0.3, h.d + 0.2)))
      // a black plastic water tank on a corner of the roof
      const ox = Math.cos(h.ry) * h.w * 0.25 + Math.sin(h.ry) * h.d * 0.25
      const oz = -Math.sin(h.ry) * h.w * 0.25 + Math.cos(h.ry) * h.d * 0.25
      tanks.current.setMatrixAt(i, m4.compose(v.set(h.x + ox, h.h + 0.9, h.z + oz), q.identity(), s.set(1, 1, 1)))
    })
    parapets.current.instanceMatrix.needsUpdate = true
    tanks.current.instanceMatrix.needsUpdate = true
  }, [houses, pitched, flat])

  return (
    <group>
      <instancedMesh ref={walls} args={[undefined, undefined, houses.length]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial map={wallTex} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={roofs} args={[roofGeo, undefined, Math.max(pitched.length, 1)]} frustumCulled={false}>
        <meshStandardMaterial {...zinc} roughness={0.65} metalness={0.3} />
      </instancedMesh>
      <instancedMesh ref={parapets} args={[undefined, undefined, Math.max(flat.length, 1)]} frustumCulled={false}>
        <boxGeometry />
        <meshStandardMaterial color="#e7dcc6" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={tanks} args={[undefined, undefined, Math.max(flat.length, 1)]} frustumCulled={false}>
        <cylinderGeometry args={[0.55, 0.55, 1.2, 12]} />
        <meshStandardMaterial color="#1f2328" roughness={0.5} />
      </instancedMesh>
    </group>
  )
}

// The walkways, to point each lamp's arm over the nearest one.
const WALKWAYS = [{ x1: -2.5, z1: -18, x2: 2.5, z2: 26 }, ...PAVING]

// Which way a lamp's arm reaches: across to the middle of the nearest walkway.
function armDirection(l) {
  let best = { d: Infinity, dx: 0, dz: 1 }
  for (const w of WALKWAYS) {
    const alongX = w.x2 - w.x1 > w.z2 - w.z1
    if (alongX && l.x >= w.x1 && l.x <= w.x2) {
      const cz = (w.z1 + w.z2) / 2
      const d = Math.abs(l.z - cz)
      if (d < best.d) best = { d, dx: 0, dz: Math.sign(cz - l.z) }
    } else if (!alongX && l.z >= w.z1 && l.z <= w.z2) {
      const cx = (w.x1 + w.x2) / 2
      const d = Math.abs(l.x - cx)
      if (d < best.d) best = { d, dx: Math.sign(cx - l.x), dz: 0 }
    }
  }
  return best
}

// Street lamps, modelled in Blender: a turned green pole on a plinth, a
// curled arm and a six-sided lantern. The glow is the lantern's own colour,
// not a real light, so lamps cost nothing extra to draw. Short lamps stand
// round the fountain, the lantern tree and the baobab.
function Lamps() {
  const lamp = useModelParts(MODELS.streetLamp, Math.PI)
  const short = useModelParts(MODELS.bollard)
  const bodies = useRef()
  const glass = useRef()
  const pools = useRef()
  const shortBodies = useRef()
  const shortGlass = useRef()
  const n = LAMPS.length
  const pool = useMemo(() => lightPoolTexture(), [])
  const one = (parts, name) => parts[name]?.[0]?.geometry

  useLayoutEffect(() => {
    const lay = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
    LAMPS.forEach((l, i) => {
      // the arm reaches towards the middle of the walkway the lamp stands by
      const { dx, dz } = armDirection(l)
      q.setFromAxisAngle(Y, Math.atan2(dx, dz))
      m4.compose(v.set(l.x, 0, l.z), q, s.set(1, 1, 1))
      bodies.current.setMatrixAt(i, m4)
      glass.current.setMatrixAt(i, m4)
      // a pool of warm light on the ground under the lantern, shown at night
      // just above the kerbs, so it never fights the grass and sidewalks for the same depth
      pools.current.setMatrixAt(i, m4.compose(v.set(l.x + dx * 0.92, 0.1, l.z + dz * 0.92), lay, s.set(7, 7, 1)))
    })
    BOLLARDS.forEach((b, i) => {
      m4.compose(v.set(b.x, 0, b.z), q.identity(), s.set(1, 1, 1))
      shortBodies.current.setMatrixAt(i, m4)
      shortGlass.current.setMatrixAt(i, m4)
    })
    ;[bodies, glass, pools, shortBodies, shortGlass].forEach((r) => (r.current.instanceMatrix.needsUpdate = true))
  }, [])

  return (
    <group>
      <instancedMesh ref={bodies} args={[one(lamp, 'metal_green'), undefined, n]} castShadow frustumCulled={false}>
        <meshStandardMaterial color="#1f4d3a" roughness={0.45} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={glass} args={[one(lamp, 'lamp_glow'), undefined, n]} frustumCulled={false}>
        <meshStandardMaterial ref={glow} color="#fff6d8" emissive="#ffcf70" emissiveIntensity={2.4} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={pools} args={[undefined, undefined, n]} frustumCulled={false} renderOrder={2}>
        <planeGeometry />
        <meshBasicMaterial
          ref={nightOnly}
          map={pool}
          color="#ffb35c"
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh ref={shortBodies} args={[one(short, 'metal_green'), undefined, BOLLARDS.length]} castShadow frustumCulled={false}>
        <meshStandardMaterial color="#1f4d3a" roughness={0.45} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={shortGlass} args={[one(short, 'lamp_glow'), undefined, BOLLARDS.length]} frustumCulled={false}>
        <meshStandardMaterial ref={glow} color="#fff6d8" emissive="#ffcf70" emissiveIntensity={1.8} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

// Soft dark patches on the ground under stalls, umbrellas and the tree seat,
// where light can't reach. Cheap stand-ins for the soft shadows that big
// computers draw, and they make every stall look planted on the ground.
export function GroundShade({ slots }) {
  const ref = useRef()
  const blob = useMemo(() => blobTexture(), [])
  const patches = useMemo(
    () => [
      ...slots.map((slot) => ({ x: slot.x, z: slot.z, ry: slot.rotationY, w: 6.2, d: 4.4, o: 0.1 })),
      ...UMBRELLAS.map((u) => ({ x: u.x, z: u.z, ry: 0, w: 3.6, d: 3.6, o: 0 })),
      { x: SQUARE.x, z: SQUARE.z, ry: 0, w: 7.5, d: 7.5, o: 0 },
    ],
    [slots],
  )
  useLayoutEffect(() => {
    const X = new THREE.Vector3(1, 0, 0)
    const lay = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2)
    patches.forEach((p, i) => {
      q.setFromAxisAngle(Y, p.ry).multiply(lay)
      // shift the patch a little towards the back of a stall, under its roof
      const ox = -Math.sin(p.ry) * p.o * p.d
      const oz = -Math.cos(p.ry) * p.o * p.d
      ref.current.setMatrixAt(i, m4.compose(v.set(p.x + ox, 0.02, p.z + oz), q, s.set(p.w, p.d, 1)))
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [patches])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, patches.length]} frustumCulled={false} renderOrder={1}>
      <planeGeometry />
      <meshBasicMaterial map={blob} transparent depthWrite={false} opacity={0.75} color="#000000" />
    </instancedMesh>
  )
}
