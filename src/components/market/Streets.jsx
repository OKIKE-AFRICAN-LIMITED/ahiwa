import { useFrame } from '@react-three/fiber'
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  ARCHES,
  BAOBAB,
  BUNTING,
  FENCES,
  FOUNTAIN,
  HALL,
  LANTERN_TREE,
  PALMS,
  PAVING,
  PLAZAS,
  STREET_EDGES,
  STRING_LIGHTS,
  VERGE,
  outsideDistance,
} from '../../data/market.js'
import { glow } from './glow.js'
import { MODELS, useModelParts, waterFallMaterial, waterPoolMaterial } from './models.js'
import { Bench, Palm, ShadeTree } from './Hall.jsx'
import { useRawTexture, useSurface } from './surfaces.js'
import { grassTexture, paintedWallTexture, pillarTexture, streetSignTexture, worldUV } from './textures.js'

const WALL_H = 2.6
const FLAG_COLORS = ['#f4c542', '#c2410c', '#fbf3e4', '#15803d', '#be185d', '#0369a1']
const LANTERN_COLORS = ['#ff9f43', '#ff6b4a', '#ffd166', '#f78c6b', '#ffb4a2']
const Y = new THREE.Vector3(0, 1, 0)

// Everything that makes up the streets around the hall: the earth, the
// painted fences, paved walkways, stone corners, arches with street names,
// flags and lanterns overhead, the fountain, the lantern tree, the baobab,
// palms and trees beyond the fences.
export default function Streets({ decor = true }) {
  return (
    <group>
      <Ground />
      <Fences decor={decor} />
      <Paving />
      <Verges />
      {ARCHES.map((a) => (
        <Arch key={a.street} {...a} decor={decor} />
      ))}
      <Bunting />
      <StringLights />
      <Fountain decor={decor} />
      <LanternTree decor={decor} />
      <Baobab decor={decor} />
      {PALMS.map(([x, z]) => (
        <Palm key={`${x},${z}`} x={x} z={z} />
      ))}
      {decor && <Benches />}
      <EdgeTrees decor={decor} />
    </group>
  )
}

// Red laterite earth, out to the horizon, under the market and the town.
function Ground() {
  const earth = useSurface('laterite', 80, 80)
  return (
    <mesh rotation-x={-Math.PI / 2} position={[5, -0.01, -10]} receiveShadow>
      <planeGeometry args={[320, 320]} />
      <meshStandardMaterial {...earth} roughness={1} />
    </mesh>
  )
}

// The painted fences round the hall and every street: cream plaster with a
// green band, a stone coping on top and square pillars every few metres.
// All the fences are one mesh, so they cost one draw call.
function Fences({ decor }) {
  const plaster = useRawTexture('plaster')
  const plasterN = useRawTexture('plasterN')
  const paint = useMemo(() => {
    const t = paintedWallTexture(plaster)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }, [plaster])
  const { walls, copings, pillars } = useMemo(() => {
    const walls = []
    const copings = []
    const pillars = []
    for (const f of FENCES) {
      if (f.invisible) continue
      const len = Math.hypot(f.x2 - f.x1, f.z2 - f.z1)
      const yaw = Math.atan2(f.z2 - f.z1, f.x2 - f.x1)
      const mx = (f.x1 + f.x2) / 2
      const mz = (f.z1 + f.z2) / 2
      const place = (g, y) => g.rotateY(-yaw).translate(mx, y, mz)
      const wall = new THREE.BoxGeometry(len, WALL_H, 0.3)
      // stretch the picture along the fence: one picture every 5 m
      const uv = wall.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / 5))
      walls.push(place(wall, WALL_H / 2))
      copings.push(place(new THREE.BoxGeometry(len + 0.1, 0.12, 0.42), WALL_H + 0.06))
      const n = Math.max(1, Math.round(len / 6))
      for (let i = 0; i <= n; i++) {
        const t = i / n
        pillars.push([f.x1 + (f.x2 - f.x1) * t, f.z1 + (f.z2 - f.z1) * t])
      }
    }
    return { walls: mergeGeometries(walls), copings: mergeGeometries(copings), pillars }
  }, [])

  const pillarRef = useRef()
  useLayoutEffect(() => {
    if (!pillarRef.current) return
    const m = new THREE.Matrix4()
    pillars.forEach(([x, z], i) => pillarRef.current.setMatrixAt(i, m.makeTranslation(x, (WALL_H + 0.3) / 2, z)))
    pillarRef.current.instanceMatrix.needsUpdate = true
  }, [pillars])

  return (
    <group>
      <mesh geometry={walls} castShadow receiveShadow>
        <meshStandardMaterial map={paint} normalMap={decor ? plasterN : null} roughness={0.95} />
      </mesh>
      <mesh geometry={copings} castShadow>
        <meshStandardMaterial color="#d9cbb0" roughness={0.9} />
      </mesh>
      {decor && (
        <instancedMesh ref={pillarRef} args={[undefined, undefined, pillars.length]} castShadow frustumCulled={false}>
          <boxGeometry args={[0.5, WALL_H + 0.3, 0.5]} />
          <meshStandardMaterial color="#efe2c8" roughness={0.95} />
        </instancedMesh>
      )}
    </group>
  )
}

// Paved walkways down each street and round stone plazas at the corners.
function Paving() {
  const pavers = useSurface('pavers')
  const cobbles = useSurface('cobbles')
  const strips = useMemo(
    () =>
      mergeGeometries(
        PAVING.map((p) => {
          const g = new THREE.PlaneGeometry(p.x2 - p.x1, p.z2 - p.z1)
          g.rotateX(-Math.PI / 2).translate((p.x1 + p.x2) / 2, 0.012, (p.z1 + p.z2) / 2)
          return worldUV(g, 2.5)
        }),
      ),
    [],
  )
  const plazas = useMemo(
    () =>
      mergeGeometries(
        PLAZAS.map((p) => {
          const g = new THREE.CircleGeometry(p.r, 40)
          g.rotateX(-Math.PI / 2).translate(p.x, 0.018, p.z)
          return worldUV(g, 3)
        }),
      ),
    [],
  )
  const kerbs = useMemo(
    () =>
      mergeGeometries(
        PLAZAS.map((p) => {
          const g = new THREE.RingGeometry(p.r - 0.15, p.r + 0.12, 40)
          return g.rotateX(-Math.PI / 2).translate(p.x, 0.03, p.z)
        }),
      ),
    [],
  )
  return (
    <group>
      <mesh geometry={strips} receiveShadow>
        <meshStandardMaterial {...pavers} roughness={0.9} />
      </mesh>
      <mesh geometry={plazas} receiveShadow>
        <meshStandardMaterial {...cobbles} roughness={0.95} />
      </mesh>
      <mesh geometry={kerbs}>
        <meshStandardMaterial color="#8a7a66" roughness={0.9} />
      </mesh>
    </group>
  )
}

// An arch over a gap in a fence: two painted pillars with lamps on top, a
// beam and a board with the street's name, readable from both sides.
// Every arch stands in a fence that runs along z, so the gap runs along z.
function Arch({ name, x, z, half, color, decor }) {
  const pillar = useMemo(() => pillarTexture(), [])
  const sign = useMemo(() => streetSignTexture(name, color), [name, color])
  return (
    <group position={[x, 0, z]}>
      {[-half, half].map((dz) => (
        <group key={dz} position={[0, 0, dz]}>
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[1, 0.8, 1]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.6, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.4, 3.6, decor ? 16 : 8]} />
            <meshStandardMaterial map={pillar} />
          </mesh>
          <mesh position={[0, 4.55, 0]}>
            <sphereGeometry args={[0.2, 12, 10]} />
            <meshStandardMaterial ref={glow} color="#fff3c4" emissive="#ffd27a" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4.15, 0]} castShadow>
        <boxGeometry args={[0.5, 0.35, half * 2 + 0.6]} />
        <meshStandardMaterial color="#5b3a1f" />
      </mesh>
      <mesh position={[0, 3.35, 0]} castShadow>
        <boxGeometry args={[0.18, 1.25, half * 2 - 0.6]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.1, 3.35, 0]} rotation-y={(s * Math.PI) / 2}>
          <planeGeometry args={[half * 2 - 0.7, 1.15]} />
          <meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.18} />
        </mesh>
      ))}
    </group>
  )
}

// Points along a sagging rope from a to b, at height top.
function rope(line, top, sag, steps) {
  const pts = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    pts.push(new THREE.Vector3(line.x1 + (line.x2 - line.x1) * t, top - Math.sin(t * Math.PI) * sag, line.z1 + (line.z2 - line.z1) * t))
  }
  return pts
}

function ropeGeometry(lines, top, sag) {
  return mergeGeometries(
    lines.map((l) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rope(l, top + 0.05, sag, 20)), 20, 0.015, 3, false)),
  )
}

function useInstances(ref, items, set) {
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    items.forEach((it, i) => {
      set(it, m, c)
      mesh.setMatrixAt(i, m)
      if (it.color) mesh.setColorAt(i, c.set(it.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [ref, items, set])
}

// Along both sides of every paved street: a stone kerb, a strip of grass
// (the short lamps stand on it), a low edge and a paved sidewalk out to the
// stall fronts. Three merged meshes for the whole market.
function Verges() {
  const pavers = useSurface('pavers')
  const grass = useMemo(() => grassTexture(), [])
  const { kerbs, lawn, walks } = useMemo(() => {
    const kerbs = []
    const lawn = []
    const walks = []
    const { kerb, grass: g, edge, walk } = VERGE
    for (const e of STREET_EDGES) {
      const len = e.a1 - e.a0
      const midA = (e.a0 + e.a1) / 2
      const piece = (from, to, h, y, list, flat) => {
        const across = to - from
        const c = e.c + e.out * (from + across / 2)
        const geo = flat ? new THREE.PlaneGeometry(e.alongX ? len : across, e.alongX ? across : len).rotateX(-Math.PI / 2) : new THREE.BoxGeometry(e.alongX ? len : across, h, e.alongX ? across : len)
        geo.translate(e.alongX ? midA : c, y, e.alongX ? c : midA)
        list.push(flat ? worldUV(geo, 2) : worldUV(geo, 2.5))
      }
      piece(0, kerb, 0.1, 0.04, kerbs)
      piece(kerb, kerb + g, 0, 0.045, lawn, true)
      piece(kerb + g, kerb + g + edge, 0.09, 0.035, kerbs)
      piece(kerb + g + edge, kerb + g + edge + walk, 0.06, 0.02, walks)
    }
    return { kerbs: mergeGeometries(kerbs.map((k) => k.toNonIndexed())), lawn: mergeGeometries(lawn.map((k) => k.toNonIndexed())), walks: mergeGeometries(walks.map((k) => k.toNonIndexed())) }
  }, [])
  return (
    <group>
      <mesh geometry={kerbs} receiveShadow castShadow>
        <meshStandardMaterial color="#9a8a74" roughness={0.9} />
      </mesh>
      <mesh geometry={lawn} receiveShadow>
        <meshStandardMaterial map={grass} roughness={1} />
      </mesh>
      <mesh geometry={walks} receiveShadow>
        <meshStandardMaterial {...pavers} color="#efe3d0" roughness={0.9} />
      </mesh>
    </group>
  )
}

// Strings of little flags across the streets, fence to fence.
function Bunting() {
  const ropes = useMemo(() => ropeGeometry(BUNTING, 4.3, 1.1), [])
  const flags = useMemo(() => {
    const list = []
    BUNTING.forEach((l, s) => {
      const yaw = Math.atan2(l.x2 - l.x1, l.z2 - l.z1)
      rope(l, 4.3, 1.1, 16)
        .slice(1, -1)
        .forEach((p, i) => list.push({ p, yaw: yaw + 0.1 * Math.sin(i + s), color: FLAG_COLORS[(i + s) % FLAG_COLORS.length] }))
    })
    return list
  }, [])
  const flagGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    // a small downward triangle across the rope
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.17, 0, 0, 0.17, 0, -0.38, 0], 3))
    g.computeVertexNormals()
    return g
  }, [])
  const ref = useRef()
  const q = useMemo(() => new THREE.Quaternion(), [])
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  useInstances(ref, flags, (f, m) => m.compose(f.p, q.setFromAxisAngle(Y, f.yaw), one))
  return (
    <group>
      <mesh geometry={ropes}>
        <meshStandardMaterial color="#3f2a1d" />
      </mesh>
      <instancedMesh ref={ref} args={[flagGeo, undefined, flags.length]} frustumCulled={false}>
        <meshStandardMaterial side={THREE.DoubleSide} roughness={0.9} />
      </instancedMesh>
    </group>
  )
}

// Strings of paper lanterns over Lantern Street. They glow brighter as
// evening comes.
function StringLights() {
  const ropes = useMemo(() => ropeGeometry(STRING_LIGHTS, 4.6, 0.8), [])
  const lanterns = useMemo(() => {
    const list = []
    STRING_LIGHTS.forEach((l, s) =>
      rope(l, 4.6, 0.8, 12)
        .slice(1, -1)
        .forEach((p, i) => list.push({ p: p.clone().setY(p.y - 0.22), color: LANTERN_COLORS[(i + s) % LANTERN_COLORS.length] })),
    )
    return list
  }, [])
  return (
    <group>
      <mesh geometry={ropes}>
        <meshStandardMaterial color="#2b1d14" />
      </mesh>
      <PaperLanterns items={lanterns} scale={0.85} />
    </group>
  )
}

// Paper lanterns, modelled in Blender: a ribbed body that glows in its own
// colour, dark caps top and bottom and a gold tassel. One draw for each part,
// however many lanterns there are.
function PaperLanterns({ items, scale = 1 }) {
  const parts = useModelParts(MODELS.paperLantern)
  const body = useRef()
  const caps = useRef()
  const tassels = useRef()
  const place = useCallback((l, m) => m.makeScale(scale, scale, scale).setPosition(l.p), [scale])
  useInstances(body, items, place)
  const plain = useMemo(() => items.map((l) => ({ p: l.p })), [items])
  useInstances(caps, plain, place)
  useInstances(tassels, plain, place)
  const one = (name) => parts[name]?.[0]?.geometry
  return (
    <group>
      <instancedMesh ref={body} args={[one('lantern_paper'), undefined, items.length]} frustumCulled={false}>
        <meshBasicMaterial ref={glow} toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={caps} args={[one('lantern_cap'), undefined, items.length]} frustumCulled={false}>
        <meshStandardMaterial color="#2b1d14" roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={tassels} args={[one('tassel'), undefined, items.length]} frustumCulled={false}>
        <meshStandardMaterial color="#f2c14e" roughness={0.7} />
      </instancedMesh>
    </group>
  )
}

// Fountain Corner's fountain, modelled in Blender: a stone basin with a band
// of teal tiles, two bowls on turned pedestals and a brass spout. Sheets of
// water run down from each bowl, the pools shimmer and rings spread out.
function Fountain({ decor }) {
  const { x, z } = FOUNTAIN
  const parts = useModelParts(MODELS.fountain)
  const plaster = useSurface('plaster', 1, 1)
  const fall = useMemo(() => waterFallMaterial(), [])
  const pool = useMemo(() => waterPoolMaterial(), [])
  const ripple = useRef()
  const fallMesh = useRef()
  const poolMesh = useRef()
  useFrame(({ clock }) => {
    const now = clock.elapsedTime
    if (fallMesh.current) fallMesh.current.material.uniforms.uTime.value = now
    if (poolMesh.current) poolMesh.current.material.uniforms.uTime.value = now
    if (!ripple.current) return
    const t = (now * 0.45) % 1
    ripple.current.scale.setScalar(1.45 + t * 0.45)
    ripple.current.material.opacity = 0.4 * (1 - t)
  })
  const solid = {
    stone: { color: '#e6dbc6', roughness: 0.9, ...plaster },
    stone_dark: { color: '#c9b99c', roughness: 0.92, ...plaster },
    teal_tile: { color: '#0f766e', roughness: 0.35 },
    brass: { color: '#c9a227', roughness: 0.35, metalness: 0.9 },
  }
  return (
    <group position={[x, 0, z]}>
      {Object.entries(solid).flatMap(([name, look]) =>
        (parts[name] ?? []).map((p) => (
          <mesh key={p.node + name} geometry={p.geometry} castShadow={decor} receiveShadow>
            <meshStandardMaterial {...look} />
          </mesh>
        )),
      )}
      {(parts.water ?? []).map((p, i) => (
        <mesh key={p.node} ref={i === 0 ? poolMesh : undefined} geometry={p.geometry} material={pool} renderOrder={3} />
      ))}
      {(parts.water_fall ?? []).map((p, i) => (
        <mesh key={p.node} ref={i === 0 ? fallMesh : undefined} geometry={p.geometry} material={fall} renderOrder={4} />
      ))}
      <mesh ref={ripple} position={[0, 0.63, 0]} rotation-x={-Math.PI / 2} renderOrder={5}>
        <ringGeometry args={[1, 1.05, decor ? 48 : 24]} />
        <meshBasicMaterial color="#e6f7ff" transparent depthWrite={false} />
      </mesh>
    </group>
  )
}

// A round seat around a tree, like the one in the square.
function Seat({ radius, decor }) {
  return (
    <group>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius + 0.1, 0.5, decor ? 32 : 16]} />
        <meshStandardMaterial color="#e8dcc6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry args={[radius + 0.12, radius + 0.12, 0.06, decor ? 32 : 16]} />
        <meshStandardMaterial color="#9a3412" />
      </mesh>
    </group>
  )
}

// Lantern Corner: a big shade tree on a round seat, hung with lanterns.
function LanternTree({ decor }) {
  const lanterns = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + 0.2
        const rr = 2.2 + (i % 3) * 0.6
        return { p: new THREE.Vector3(Math.cos(a) * rr, 4.1 - (i % 2) * 0.35, Math.sin(a) * rr), color: LANTERN_COLORS[i % LANTERN_COLORS.length] }
      }),
    [],
  )
  return (
    <group position={[LANTERN_TREE.x, 0, LANTERN_TREE.z]}>
      <Seat radius={LANTERN_TREE.seat} decor={decor} />
      <ShadeTree decor={decor} />
      <PaperLanterns items={lanterns} scale={1} />
    </group>
  )
}

// The baobab in Baobab Garden: a huge grey trunk, stubby branches reaching
// up with small tufts of leaves, on a round seat.
function Baobab({ decor }) {
  const branches = [0, 1.05, 2.1, 3.15, 4.2, 5.25]
  return (
    <group position={[BAOBAB.x, 0, BAOBAB.z]}>
      <Seat radius={BAOBAB.seat} decor={decor} />
      <mesh position={[0, 3.2, 0]} castShadow>
        <cylinderGeometry args={[1.05, 1.75, 6.4, decor ? 14 : 9]} />
        <meshStandardMaterial color="#9c8d7a" roughness={1} flatShading />
      </mesh>
      {branches.map((a, i) => {
        const lean = 0.65 + (i % 2) * 0.25
        const bx = Math.cos(a) * 1.2
        const bz = Math.sin(a) * 1.2
        const len = 2.4 + (i % 3) * 0.5
        const tipX = bx + Math.cos(a) * Math.sin(lean) * len
        const tipZ = bz + Math.sin(a) * Math.sin(lean) * len
        const tipY = 6.2 + Math.cos(lean) * len
        const dir = new THREE.Vector3(Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean))
        const turn = new THREE.Quaternion().setFromUnitVectors(Y, dir)
        return (
          <group key={i}>
            <mesh position={[(bx + tipX) / 2, (6.2 + tipY) / 2, (bz + tipZ) / 2]} quaternion={turn} castShadow>
              <cylinderGeometry args={[0.18, 0.42, len, 6]} />
              <meshStandardMaterial color="#9c8d7a" roughness={1} flatShading />
            </mesh>
            <mesh position={[tipX, tipY + 0.4, tipZ]} scale={[1, 0.6, 1]} castShadow>
              <icosahedronGeometry args={[1.1 + (i % 2) * 0.3, decor ? 1 : 0]} />
              <meshStandardMaterial color={i % 2 ? '#6b8e23' : '#7a9a2e'} roughness={0.9} flatShading />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

// Benches round the fountain, the lantern tree and the baobab.
function Benches() {
  const spots = []
  for (const p of PLAZAS) {
    for (const a of [0.6, 2.4, 3.8, 5.4]) {
      const rr = p.r - 1.4
      spots.push({ x: p.x + Math.cos(a) * rr, z: p.z + Math.sin(a) * rr, ry: -a + Math.PI / 2 })
    }
  }
  return spots
    .filter((s) => !PAVING.some((w) => s.x > w.x1 - 0.5 && s.x < w.x2 + 0.5 && s.z > w.z1 - 0.5 && s.z < w.z2 + 0.5))
    .map((s, i) => <Bench key={i} x={s.x} z={s.z} ry={s.ry} />)
}

function seeded(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

// Shade trees just beyond the fences, all round the market. Instanced, so
// they cost three draw calls however many there are.
function EdgeTrees({ decor }) {
  const trees = useMemo(() => {
    const rand = seeded(29)
    const list = []
    for (const f of FENCES) {
      if (f.invisible) continue
      const len = Math.hypot(f.x2 - f.x1, f.z2 - f.z1)
      const nx = -(f.z2 - f.z1) / len
      const nz = (f.x2 - f.x1) / len
      for (let d = 4; d < len; d += 9) {
        for (const side of [-1, 1]) {
          const off = 3.8 + rand() * 2.5
          const x = f.x1 + ((f.x2 - f.x1) * d) / len + nx * off * side
          const z = f.z1 + ((f.z2 - f.z1) * d) / len + nz * off * side
          const out = outsideDistance(x, z)
          if (out < 2.5 || out > 8) continue
          if (Math.abs(x) < 9 && z > HALL.entranceZ) continue // the road to the gate
          if (list.some((t) => Math.hypot(t.x - x, t.z - z) < 5.5)) continue
          list.push({ x, z, s: 0.85 + rand() * 0.4, color: rand() < 0.5 ? '#2f6b2f' : '#3f7d32' })
        }
      }
    }
    return list
  }, [])
  const trunks = useRef()
  const crowns = useRef()
  const tops = useRef()
  const one = useMemo(() => new THREE.Quaternion(), [])
  useInstances(trunks, trees, (t, m) => m.compose(new THREE.Vector3(t.x, 2 * t.s, t.z), one, new THREE.Vector3(t.s, t.s, t.s)))
  useInstances(crowns, trees, (t, m) => m.compose(new THREE.Vector3(t.x, 4.8 * t.s, t.z), one, new THREE.Vector3(t.s, t.s * 0.8, t.s)))
  const topSet = useMemo(() => trees.map((t) => ({ ...t, color: '#4f8f3a' })), [trees])
  useInstances(tops, decor ? topSet : [], (t, m) =>
    m.compose(new THREE.Vector3(t.x + 0.8 * t.s, 5.7 * t.s, t.z + 0.4 * t.s), one, new THREE.Vector3(t.s, t.s * 0.8, t.s)),
  )
  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, trees.length]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.25, 0.35, 4, 6]} />
        <meshStandardMaterial color="#5b3a1f" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, trees.length]} castShadow frustumCulled={false}>
        <icosahedronGeometry args={[2.2, decor ? 1 : 0]} />
        <meshStandardMaterial flatShading roughness={0.9} />
      </instancedMesh>
      {decor && (
        <instancedMesh ref={tops} args={[undefined, undefined, trees.length]} castShadow frustumCulled={false}>
          <icosahedronGeometry args={[1.4, 0]} />
          <meshStandardMaterial flatShading roughness={0.9} />
        </instancedMesh>
      )}
    </group>
  )
}
