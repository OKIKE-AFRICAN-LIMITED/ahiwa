import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { SQUARE, UMBRELLAS, facing } from '../../data/market.js'
import { MODELS, useModelParts } from './models.js'
import { blobTexture } from './textures.js'

// Shoppers, sellers and hawkers, with body parts modelled in Blender: legs with
// feet, a flared wrapper or trousers, a top with shoulders, arms with hands, a
// head with a face, and a gele, a fila cap or short hair. Each body part is one
// instanced mesh, so the whole crowd costs about a dozen draw calls even on phones.

const CLOTH = ['#c2410c', '#15803d', '#7c3aed', '#f4c542', '#0369a1', '#be185d', '#0f766e', '#fbf3e4', '#a16207', '#1e3a8a', '#dc2626']
const DARK = ['#1f2937', '#3f2a1d', '#374151', '#1e3a8a', '#44403c']
const SKIN = ['#5a3825', '#6b4430', '#7d5038', '#4a2e1f', '#8a5a3c', '#3d2618']
const TRAY = ['#e85d04', '#ffba08', '#d62828', '#2d6a4f', '#e9d8a6']

// Body parts. Each is a unit shape; every person gets a matrix and colour per part.
const PARTS = ['legL', 'legR', 'skirt', 'torso', 'armL', 'armR', 'head', 'eyes', 'gele', 'fila', 'hair', 'tray', 'load']

function seeded(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

// The loop that walkers follow: down one side of the walkway, round the square
// behind the tree, back up the other side, and across in front of the gate.
function buildLoop() {
  const pts = []
  const { x: cx, z: cz } = SQUARE
  const R = 5.4
  pts.push(new THREE.Vector3(-1.2, 0, 19.5))
  pts.push(new THREE.Vector3(-1.2, 0, -18.5))
  const a0 = Math.PI / 2 + 0.24
  const a1 = Math.PI / 2 - 0.24 + Math.PI * 2
  for (let i = 0; i <= 28; i++) {
    const a = a0 + ((a1 - a0) * i) / 28
    pts.push(new THREE.Vector3(cx + Math.cos(a) * R, 0, cz + Math.sin(a) * R))
  }
  pts.push(new THREE.Vector3(1.2, 0, -18.5))
  pts.push(new THREE.Vector3(1.2, 0, 19.5))
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.1)
  return { curve, length: curve.getLength() }
}

// A closed path through the given points, for walkers to follow.
function path(points, tension = 0.2) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    'catmullrom',
    tension,
  )
  return { curve, length: curve.getLength() }
}

// The grand loop round the market: out of the square along Second Street,
// round the fountain, up Lantern Street, round the lantern tree, back west
// to the hall through Lantern Street's arch and down the walkway again.
function buildGrandLoop() {
  return path([
    [6, -24.6],
    [30, -24.6],
    [50, -24.4],
    [52.6, -22.2],
    [54.6, -19],
    [54.8, -6],
    [54.8, 14.5],
    [53.6, 17],
    [50, 18.8],
    [30, 18.8],
    [14, 18.6],
    [6, 18.4],
    [2, 16],
    [1.6, 0],
    [1.6, -16.5],
    [4.6, -20.5],
  ])
}

// Palm Lane: out from the hall's west arch to Palm Corner, down to Baobab
// Garden, round the baobab and back.
function buildPalmLoop() {
  return path([
    [-10, -1.2],
    [-30, -1.1],
    [-48.6, -1.2],
    [-48.8, -20],
    [-48.8, -38.6],
    [-46.2, -42],
    [-47, -47.4],
    [-50, -48.4],
    [-53.4, -46.6],
    [-53.8, -42],
    [-51.2, -38.6],
    [-51.2, -20],
    [-51.4, -3],
    [-48, -2.9],
    [-30, -2.9],
    [-10, -2.9],
  ])
}

function makePeople(slots, count) {
  const rand = seeded(13)
  const pick = (arr) => arr[Math.floor(rand() * arr.length)]
  const list = []
  const person = (props) => {
    const woman = rand() < 0.55
    list.push({
      woman,
      height: 0.92 + rand() * 0.14,
      top: pick(CLOTH),
      bottom: woman ? pick(CLOTH) : pick(DARK),
      skin: pick(SKIN),
      hat: woman ? (rand() < 0.75 ? 'gele' : 'none') : rand() < 0.5 ? 'fila' : 'none',
      hatColor: woman ? pick(CLOTH) : pick(['#7c2d12', '#1f2937', '#fbf3e4', '#15803d']),
      phase: rand() * 100,
      speed: 0.9 + rand() * 0.5,
      ...props,
    })
  }

  // sellers behind the counters of shops
  slots.forEach((slot) => {
    if (!slot.shop) return
    const f = facing(slot)
    const along = (rand() - 0.5) * 1.2 // somewhere along the counter
    person({ kind: 'seller', x: slot.x + f.x * 0.25 + f.z * along, z: slot.z + f.z * 0.25 - f.x * along, yaw: slot.rotationY })
  })
  // traders under the umbrellas in the square
  UMBRELLAS.forEach((u) => person({ kind: 'seller', x: u.x, z: u.z - 0.75, yaw: 0 }))
  // walkers on the grand loop round the market and down Palm Lane
  for (let i = 0; i < 6; i++) {
    person({ kind: 'walk', route: 1, offset: i / 6 + rand() * 0.04, lane: (rand() - 0.5) * 0.6, tray: i === 2, trayColor: pick(TRAY) })
  }
  for (let i = 0; i < 3; i++) {
    person({ kind: 'walk', route: 2, offset: i / 3 + rand() * 0.05, lane: (rand() - 0.5) * 0.5, tray: i === 1, trayColor: pick(TRAY) })
  }
  // walkers on the main loop, a few carrying trays on their heads (every other
  // one first, so phones with a smaller crowd still spread them round the loop)
  for (const i of [0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5, 11]) {
    person({ kind: 'walk', offset: i / 12 + rand() * 0.03, lane: (rand() - 0.5) * 0.7, tray: i % 4 === 1, trayColor: pick(TRAY) })
  }
  // browsers in front of stalls
  slots.forEach((slot, i) => {
    if (!slot.shop && i % 2) return
    const f = facing(slot)
    const along = (rand() - 0.5) * 2.2
    person({ kind: 'stand', x: slot.x + f.x * 3.05 + f.z * along, z: slot.z + f.z * 3.05 - f.x * along, yaw: slot.rotationY + Math.PI })
  })
  // people chatting in the square, in pairs facing each other
  const chats = [
    [-2.7, -23.3],
    [2.9, -28.6],
    [-2.2, -29.2],
  ]
  chats.forEach(([x, z]) => {
    person({ kind: 'stand', x: x - 0.4, z, yaw: Math.PI / 2 })
    person({ kind: 'stand', x: x + 0.4, z, yaw: -Math.PI / 2 })
  })
  return list.slice(0, count)
}

// Which Blender part each instanced mesh uses (left and right share one).
const MODEL_PART = { legL: 'leg', legR: 'leg', armL: 'arm', armR: 'arm' }
const hatPart = (p) => (p.hat === 'gele' ? 'gele' : p.hat === 'fila' ? 'fila' : 'hair')

// Scratch objects, reused every frame.
const base = new THREE.Matrix4()
const part = new THREE.Matrix4()
const tmpM = new THREE.Matrix4()
const pos = new THREE.Vector3()
const quat = new THREE.Quaternion()
const scl = new THREE.Vector3()
const Y = new THREE.Vector3(0, 1, 0)
const X = new THREE.Vector3(1, 0, 0)
const Z = new THREE.Vector3(0, 0, 1)
const zero = new THREE.Matrix4().makeScale(0, 0, 0)
const tangent = new THREE.Vector3()

// A limb hanging from a pivot: rotate about x by `swing`, then reach down.
function limb(out, px, py, pz, swing, w, len, d, roll = 0) {
  out.makeTranslation(px, py, pz)
  if (roll) out.multiply(tmpM.makeRotationAxis(Z, roll))
  out.multiply(tmpM.makeRotationAxis(X, swing))
  out.multiply(tmpM.makeTranslation(0, -len / 2, 0))
  out.multiply(tmpM.makeScale(w, len, d))
  return out
}

function box(out, x, y, z, w, h, d) {
  return out.makeTranslation(x, y, z).multiply(tmpM.makeScale(w, h, d))
}

export default function People({ slots, count = 20, blobShadows = false }) {
  const refs = useRef({})
  const blobs = useRef()
  const loops = useMemo(() => [buildLoop(), buildGrandLoop(), buildPalmLoop()], [])
  const people = useMemo(() => makePeople(slots, count), [slots, count])
  const blob = useMemo(() => blobTexture(), [])
  const model = useModelParts(MODELS.people)

  const update = (t) => {
    const r = refs.current
    people.forEach((p, i) => {
      let x = p.x
      let z = p.z
      let yaw = p.yaw ?? 0
      let swing = 0
      let bob = 0
      let armL = 0
      let armR = 0
      let lean = 0

      if (p.kind === 'walk') {
        const loop = loops[p.route ?? 0]
        const u = (p.offset + (t * p.speed) / loop.length) % 1
        loop.curve.getPointAt(u, pos)
        loop.curve.getTangentAt(u, tangent)
        // step sideways from the centre line to keep two-way traffic apart
        x = pos.x + tangent.z * p.lane
        z = pos.z - tangent.x * p.lane
        yaw = Math.atan2(tangent.x, tangent.z)
        const step = t * p.speed * 5.2 + p.phase
        // shorter steps in a wrapper, so the legs stay inside it
        swing = Math.sin(step) * (p.woman ? 0.24 : 0.55)
        bob = Math.abs(Math.cos(step)) * 0.035
        armL = -swing * 0.8
        armR = swing * 0.8
        if (p.tray) armL = -2.85 // holding the tray on the head
      } else {
        // standing: a little sway and breathing; sellers now and then wave a hand
        const s = t * 0.9 + p.phase
        lean = Math.sin(s * 0.5) * 0.025
        armL = Math.sin(s) * 0.06
        armR = -Math.sin(s * 1.1) * 0.06
        if (p.kind === 'seller' && Math.sin(t * 0.35 + p.phase) > 0.93) armR = -2.4 + Math.sin(t * 7) * 0.25
      }

      const h = p.height
      base.compose(pos.set(x, bob, z), quat.setFromAxisAngle(Y, yaw), scl.set(h, h, h))
      if (lean) base.multiply(tmpM.makeRotationAxis(Z, lean))

      const put = (name, local) => r[name]?.setMatrixAt(i, part.multiplyMatrices(base, local))

      put('legL', limb(tmpPart(), -0.1, 0.86, 0, swing, 0.13, 0.84, 0.14))
      put('legR', limb(tmpPart(), 0.1, 0.86, 0, -swing, 0.13, 0.84, 0.14))
      if (p.woman) put('skirt', box(tmpPart(), 0, 0.5, 0, 0.27, 0.76, 0.27))
      else r.skirt?.setMatrixAt(i, zero)
      // men's tops run a little longer, like a kaftan
      put('torso', p.woman ? box(tmpPart(), 0, 1.16, 0, 0.4, 0.6, 0.24) : box(tmpPart(), 0, 1.08, 0, 0.44, 0.76, 0.26))
      put('armL', limb(tmpPart(), -0.235, 1.43, 0, armL, 0.1, 0.62, 0.11, -0.06))
      put('armR', limb(tmpPart(), 0.235, 1.43, 0, armR, 0.1, 0.62, 0.11, 0.06))
      put('head', box(tmpPart(), 0, 1.6, 0, 0.13, 0.15, 0.13))
      put('eyes', box(tmpPart(), 0, 1.6, 0, 0.13, 0.15, 0.13))
      for (const h of ['gele', 'fila', 'hair']) if (h !== hatPart(p)) r[h]?.setMatrixAt(i, zero)
      if (p.hat === 'gele') put('gele', box(tmpPart(), 0, 1.73, -0.01, 0.2, 0.13, 0.18))
      else if (p.hat === 'fila') put('fila', box(tmpPart(), 0.02, 1.73, 0, 0.13, 0.08, 0.13))
      else put('hair', box(tmpPart(), 0, 1.645, 0.005, 0.138, 0.15, 0.138))
      if (p.tray) {
        put('tray', box(tmpPart(), 0, 1.78, 0, 0.32, 0.05, 0.32))
        put('load', box(tmpPart(), 0, 1.84, 0, 0.26, 0.12, 0.26))
      } else {
        r.tray?.setMatrixAt(i, zero)
        r.load?.setMatrixAt(i, zero)
      }
      if (blobShadows && blobs.current) {
        blobs.current.setMatrixAt(i, part.compose(pos.set(x, 0.025, z), quat.setFromAxisAngle(X, -Math.PI / 2), scl.set(1, 1, 1)))
      }
    })
    PARTS.forEach((name) => {
      if (r[name]) r[name].instanceMatrix.needsUpdate = true
    })
    if (blobShadows && blobs.current) blobs.current.instanceMatrix.needsUpdate = true
  }

  // colours once
  useLayoutEffect(() => {
    const c = new THREE.Color()
    people.forEach((p, i) => {
      const set = (name, hex) => refs.current[name]?.setColorAt(i, c.set(hex))
      set('legL', p.woman ? p.skin : p.bottom)
      set('legR', p.woman ? p.skin : p.bottom)
      set('skirt', p.bottom)
      set('torso', p.top)
      set('armL', p.skin)
      set('armR', p.skin)
      set('head', p.skin)
      set('eyes', '#1a1410')
      set('gele', p.hatColor)
      set('fila', p.hatColor)
      set('hair', '#1c1917')
      set('tray', '#c8a16a')
      set('load', p.trayColor ?? '#e85d04')
    })
    PARTS.forEach((name) => {
      const m = refs.current[name]
      if (m?.instanceColor) m.instanceColor.needsUpdate = true
    })
    update(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people])

  useFrame((state) => update(state.clock.elapsedTime))

  const n = people.length
  const mesh = (name, props = {}) => (
    <instancedMesh
      key={name}
      ref={(m) => (refs.current[name] = m)}
      args={[model[MODEL_PART[name] ?? name]?.[0]?.geometry, undefined, n]}
      castShadow={!blobShadows && name !== 'eyes'}
      frustumCulled={false}
      {...props}
    >
      <meshStandardMaterial roughness={name === 'eyes' ? 0.3 : 0.85} />
    </instancedMesh>
  )

  return (
    <group>
      {PARTS.map((name) => mesh(name))}
      {blobShadows && (
        <instancedMesh ref={blobs} args={[undefined, undefined, n]} frustumCulled={false} renderOrder={1}>
          <planeGeometry args={[0.9, 0.9]} />
          <meshBasicMaterial map={blob} transparent depthWrite={false} />
        </instancedMesh>
      )}
    </group>
  )
}

// One reusable matrix for building a part before it is multiplied by the
// person's own matrix.
const scratchPart = new THREE.Matrix4()
function tmpPart() {
  return scratchPart.identity()
}
