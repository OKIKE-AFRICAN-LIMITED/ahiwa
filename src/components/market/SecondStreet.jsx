import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { STREET_B } from '../../data/market.js'
import { groundTexture, pavingTexture, pillarTexture, repeated, streetSignTexture, wallTexture } from './textures.js'

const WALL_H = 2.6
const FLAG_COLORS = ['#f4c542', '#c2410c', '#fbf3e4', '#15803d', '#be185d', '#0369a1']

// Second Street: a paved street off the square, through an arch in the hall's
// east fence, with its own fences, bunting and a far wall.
export default function SecondStreet({ decor = true }) {
  const { z, startX, endX, northZ, southZ, openingHalf } = STREET_B
  const length = endX - startX
  const midX = (startX + endX) / 2
  const width = southZ - northZ

  const ground = useMemo(() => repeated(groundTexture(), 5, 6), [])
  const paving = useMemo(() => repeated(pavingTexture(), 1.5, 11), [])
  const wallLong = useMemo(() => repeated(wallTexture(), 6, 1), [])
  const wallEnd = useMemo(() => repeated(wallTexture(), 4, 1), [])
  const walkStart = startX - 3.2 // the paving starts inside the square
  const walkLen = endX - 0.4 - walkStart

  return (
    <group>
      {/* earth beyond the hall's floor, under the street and its trees */}
      <mesh rotation-x={-Math.PI / 2} position={[(24 + endX + 12) / 2, -0.005, z]} receiveShadow>
        <planeGeometry args={[endX + 12 - 24, width + 18]} />
        <meshStandardMaterial map={ground} roughness={1} />
      </mesh>
      {/* the paved street, running along x */}
      <mesh rotation-x={-Math.PI / 2} rotation-z={Math.PI / 2} position={[walkStart + walkLen / 2, 0.012, z]} receiveShadow>
        <planeGeometry args={[5, walkLen]} />
        <meshStandardMaterial map={paving} roughness={0.9} />
      </mesh>
      {[-2.65, 2.65].map((dz) => (
        <mesh key={dz} position={[startX + length / 2, 0.04, z + dz]} receiveShadow>
          <boxGeometry args={[length, 0.08, 0.3]} />
          <meshStandardMaterial color="#5f5750" />
        </mesh>
      ))}

      {/* fences either side and the far wall */}
      {[northZ, southZ].map((fz) => (
        <mesh key={fz} position={[midX, WALL_H / 2, fz]} receiveShadow>
          <boxGeometry args={[length, WALL_H, 0.3]} />
          <meshStandardMaterial map={wallLong} />
        </mesh>
      ))}
      <mesh position={[endX, WALL_H / 2, z]} receiveShadow>
        <boxGeometry args={[0.3, WALL_H, width]} />
        <meshStandardMaterial map={wallEnd} />
      </mesh>

      <Arch x={startX} z={z} half={openingHalf + 0.2} decor={decor} />
      <StreetBunting from={startX + 2} to={endX - 2} north={northZ} south={southZ} />
    </group>
  )
}

// The arch over the opening: two painted pillars and a street-name board
// that reads from both sides.
function Arch({ x, z, half, decor }) {
  const pillar = useMemo(() => pillarTexture(), [])
  const sign = useMemo(() => streetSignTexture(STREET_B.name), [])
  return (
    <group position={[x, 0, z]}>
      {[-half, half].map((dz) => (
        <group key={dz} position={[0, 0, dz]}>
          <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[1, 0.8, 1]} />
            <meshStandardMaterial color="#0b5a8a" roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.6, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.4, 3.6, decor ? 16 : 8]} />
            <meshStandardMaterial map={pillar} />
          </mesh>
          {/* lamp on top of each pillar */}
          <mesh position={[0, 4.55, 0]}>
            <sphereGeometry args={[0.2, 12, 10]} />
            <meshStandardMaterial color="#fff3c4" emissive="#ffd27a" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* beam and the sign, facing both ways along the street */}
      <mesh position={[0, 4.15, 0]} castShadow>
        <boxGeometry args={[0.5, 0.35, half * 2 + 0.6]} />
        <meshStandardMaterial color="#5b3a1f" />
      </mesh>
      <mesh position={[0, 3.35, 0]} castShadow>
        <boxGeometry args={[0.18, 1.25, half * 2 - 0.6]} />
        <meshStandardMaterial color="#073e60" />
      </mesh>
      <mesh position={[-0.1, 3.35, 0]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[half * 2 - 0.7, 1.15]} />
        <meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0.1, 3.35, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[half * 2 - 0.7, 1.15]} />
        <meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.18} />
      </mesh>
    </group>
  )
}

// Strings of little flags across the street, from fence to fence.
function StreetBunting({ from, to, north, south }) {
  const strings = useMemo(() => {
    const xs = []
    for (let x = from; x <= to; x += 7) xs.push(x)
    return xs
  }, [from, to])
  const flags = useMemo(() => {
    const list = []
    strings.forEach((x, s) => {
      const n = 16
      for (let i = 1; i < n; i++) {
        const t = i / n
        const fz = north + (south - north) * t
        const sag = Math.sin(t * Math.PI) * 1.1
        list.push({ x, z: fz, y: 4.3 - sag, color: FLAG_COLORS[(i + s) % FLAG_COLORS.length] })
      }
    })
    return list
  }, [strings, north, south])

  const ropeGeo = useMemo(() => {
    const geos = strings.map((x) => {
      const pts = []
      for (let i = 0; i <= 20; i++) {
        const t = i / 20
        pts.push(new THREE.Vector3(x, 4.35 - Math.sin(t * Math.PI) * 1.1, north + (south - north) * t))
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.015, 3, false)
    })
    return geos
  }, [strings, north, south])

  const flagGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    // a small downward triangle, facing along x
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.17, 0, 0, 0.17, 0, -0.38, 0], 3))
    g.computeVertexNormals()
    return g
  }, [])

  return (
    <group>
      {ropeGeo.map((geo, i) => (
        <mesh key={i} geometry={geo}>
          <meshStandardMaterial color="#3f2a1d" />
        </mesh>
      ))}
      <Flags flags={flags} geometry={flagGeo} />
    </group>
  )
}

function Flags({ flags, geometry }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const mesh = ref.current
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    flags.forEach((f, i) => {
      mesh.setMatrixAt(i, m.makeTranslation(f.x, f.y, f.z))
      mesh.setColorAt(i, c.set(f.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [flags])
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, flags.length]} frustumCulled={false}>
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.9} />
    </instancedMesh>
  )
}
