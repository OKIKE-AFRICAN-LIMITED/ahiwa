import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor, Sky } from '@react-three/drei'
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { AREAS, STREETS } from '../../data/market.js'
import { QUALITY } from '../../lib/quality.js'
import Hall from './Hall.jsx'
import Stall from './Stall.jsx'
import Player from './Player.jsx'
import People from './People.jsx'
import Streets from './Streets.jsx'
import Surroundings, { GroundShade } from './Surroundings.jsx'
import Billboards from './Billboards.jsx'
import MarketTextures from './materials.jsx'
import { setGlow } from './glow.js'

// The finishing effects load only on devices that use them.
const Effects = lazy(() => import('./Effects.jsx'))

// Shared between the shadow baker and the stall culling on phones: while a
// shadow is being drawn, every stall shows, so all of them cast one.
const bake = { now: false }

export default function MarketScene({ slots, billboards = [], quality = 'high', inputRef, teleport, nearestId, onMove, onSelect, onReady }) {
  const q = QUALITY[quality] ?? QUALITY.high
  const [dpr, setDpr] = useState(q.dpr[1])

  return (
    <Canvas
      shadows={q.shadows ? 'soft' : q.bake ? 'percentage' : false}
      dpr={dpr}
      gl={{ antialias: q.antialias, powerPreference: 'high-performance' }}
      camera={{ fov: 70, near: 0.1, far: 200 }}
      className="market-canvas"
    >
      {/* If the frame rate drops, lower the resolution; raise it again when there's room. */}
      <PerformanceMonitor
        onDecline={() => setDpr(q.dpr[0])}
        onIncline={() => setDpr(q.dpr[1])}
        flipflops={3}
        onFallback={() => setDpr(1)}
      />
      <DayCycle q={q} />
      {/* The market waits for its textures (about half a megabyte), then shows. */}
      <Suspense fallback={null}>
        <MarketTextures normals={q.decor}>
          {q.bake && <ShadowBaker deps={[slots, billboards]} />}
          <Hall decor={q.decor} />
          <Streets decor={q.decor} />
          <Surroundings decor={q.decor} />
          <Billboards boards={billboards} />
          <GroundShade slots={slots} />
          {STREETS.map((street) => (
            <StreetStalls key={street.id} street={street.id} cull={!q.decor}>
              {slots
                .filter((slot) => (slot.street ?? 'main') === street.id)
                .map((slot) => (
                  <Stall key={slot.id} slot={slot} highlighted={slot.id === nearestId} onSelect={onSelect} detail={q.decor} />
                ))}
            </StreetStalls>
          ))}
          <People slots={slots} count={q.crowd} blobShadows={!q.shadows} />
          <Ready onReady={onReady} />
        </MarketTextures>
      </Suspense>
      <Player inputRef={inputRef} teleport={teleport} onMove={onMove} />
      {q.effects && (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
    </Canvas>
  )
}

// Shown once the textures have loaded: two animation frames later the first
// picture of the market is on screen.
function Ready({ onReady }) {
  useEffect(() => {
    let b
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => onReady?.())
    })
    return () => {
      cancelAnimationFrame(a)
      cancelAnimationFrame(b)
    }
  }, [onReady])
  return null
}

// On phones, shadows are drawn once with the sun held still and then reused.
// They're drawn again when the stalls or billboards change.
function ShadowBaker({ deps }) {
  const pending = useRef(2)
  useEffect(() => {
    pending.current = 2
    // and once more a moment later, after pictures on new stalls have loaded
    const t = setTimeout(() => (pending.current = 1), 1500)
    return () => clearTimeout(t)
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ gl }) => {
    gl.shadowMap.autoUpdate = false
    bake.now = pending.current > 0
    if (bake.now) {
      gl.shadowMap.needsUpdate = true
      pending.current -= 1
    }
  })
  return null
}

// On phones, a street's stalls are drawn only when the shopper is within
// 16 m of the street. Fences hide the rest.
function StreetStalls({ street, cull, children }) {
  const ref = useRef()
  const areas = useMemo(() => AREAS.filter((a) => a.street === street), [street])
  useFrame(({ camera }) => {
    if (!cull || !ref.current) return
    if (bake.now) {
      ref.current.visible = true
      return
    }
    const { x, z } = camera.position
    ref.current.visible = areas.some((a) => {
      const dx = Math.max(a.x1 - x, 0, x - a.x2)
      const dz = Math.max(a.z1 - z, 0, z - a.z2)
      return dx * dx + dz * dz < 256
    })
  })
  return <group ref={ref}>{children}</group>
}

// The day turns slowly to a golden late afternoon, then to dusk with the
// lanterns glowing, and back, every eight minutes. On phones the sun's
// direction stays put (its shadows are drawn once); only the colours change.
const CYCLE = 480 // seconds
const KEYS = [
  // t: seconds into the cycle
  { t: 0, name: 'day' },
  { t: 200, name: 'day' },
  { t: 260, name: 'golden' },
  { t: 300, name: 'golden' },
  { t: 350, name: 'dusk' },
  { t: 410, name: 'dusk' },
  { t: 480, name: 'day' },
]
const LOOKS = {
  day: {
    sun: '#ffd9a0', sunI: 1.9, elev: 0.84, sky: '#ffeccc', ground: '#6e3f22', hemiI: 0.5,
    fill: '#bcd4ff', fillI: 0.35, fog: '#f6dfb8', env: 0.55, glow: 1, skyElev: 0.37,
  },
  golden: {
    sun: '#ffb36b', sunI: 1.65, elev: 0.5, sky: '#ffd8aa', ground: '#6a3a20', hemiI: 0.45,
    fill: '#b8c8ff', fillI: 0.33, fog: '#f2c79a', env: 0.45, glow: 1.4, skyElev: 0.16,
  },
  dusk: {
    sun: '#ff8a5c', sunI: 0.95, elev: 0.3, sky: '#bfa8d8', ground: '#4a2c22', hemiI: 0.44,
    fill: '#9fb4ff', fillI: 0.42, fog: '#b78f95', env: 0.34, glow: 2.6, skyElev: 0.04,
  },
}
const TARGET = new THREE.Vector3(3, 0, -10) // the middle of the market
const AZIMUTH = Math.atan2(8, 18) // the sun comes from the east-north-east

function lookAt(time) {
  const t = time % CYCLE
  let i = 0
  while (KEYS[i + 1].t < t) i++
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const k = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t)
  return { a: LOOKS[a.name], b: LOOKS[b.name], k: k * k * (3 - 2 * k) }
}

// Start at a random point of the day, so visitors don't all arrive at noon.
const START = Math.random() * 200

function DayCycle({ q }) {
  const sun = useRef()
  const fill = useRef()
  const hemi = useRef()
  const sky = useRef()
  const fog = useMemo(() => new THREE.Fog('#f6dfb8', 40, 130), [])
  const target = useMemo(() => {
    const o = new THREE.Object3D()
    o.position.copy(TARGET)
    return o
  }, [])
  const c = useMemo(() => ({ a: new THREE.Color(), b: new THREE.Color() }), [])
  const lerpColor = (out, x, y, k) => out.set(c.a.set(x).lerp(c.b.set(y), k))
  const num = (x, y, k) => x + (y - x) * k
  const sunDir = (elev) =>
    new THREE.Vector3(Math.cos(elev) * Math.cos(AZIMUTH), Math.sin(elev), Math.cos(elev) * Math.sin(AZIMUTH))

  const last = useRef(-1)

  useFrame(({ clock, scene }) => {
    const time = START + clock.elapsedTime
    // colours change slowly: on phones, once every half second is plenty
    if (!q.decor && time - last.current < 0.5) return
    last.current = time
    const { a, b, k } = lookAt(time)
    if (sun.current) {
      lerpColor(sun.current.color, a.sun, b.sun, k)
      sun.current.intensity = num(a.sunI, b.sunI, k)
      const elev = q.bake ? LOOKS.day.elev : num(a.elev, b.elev, k)
      sun.current.position.copy(TARGET).addScaledVector(sunDir(elev), 70)
    }
    if (fill.current) {
      lerpColor(fill.current.color, a.fill, b.fill, k)
      fill.current.intensity = num(a.fillI, b.fillI, k)
    }
    if (hemi.current) {
      lerpColor(hemi.current.color, a.sky, b.sky, k)
      lerpColor(hemi.current.groundColor, a.ground, b.ground, k)
      hemi.current.intensity = num(a.hemiI, b.hemiI, k)
    }
    lerpColor(fog.color, a.fog, b.fog, k)
    if (scene.background?.isColor) scene.background.copy(fog.color)
    scene.environmentIntensity = num(a.env, b.env, k)
    const uniforms = sky.current?.material?.uniforms
    if (uniforms) uniforms.sunPosition.value.copy(sunDir(num(a.skyElev, b.skyElev, k))).multiplyScalar(100)
    setGlow(num(a.glow, b.glow, k))
  })

  const size = q.shadowMap || 1024
  return (
    <>
      <color attach="background" args={['#f6dfb8']} />
      <primitive attach="fog" object={fog} />
      <Sky ref={sky} sunPosition={[45, 18, 20]} turbidity={7} rayleigh={1.4} mieCoefficient={0.006} mieDirectionalG={0.85} />
      {/* soft light from all round: a warm sky, a bright sun patch and the red earth,
          drawn once into a light map. Gives the painted surfaces gentle, natural shading. */}
      <Environment frames={1} resolution={q.decor ? 256 : 64} environmentIntensity={0.55}>
        <Lightformer form="rect" intensity={1.6} color="#ffe6c0" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="circle" intensity={5} color="#ffd59a" position={[30, 14, 12]} scale={8} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.9} color="#bcd4ff" position={[-30, 8, -12]} scale={[30, 10, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.6} color="#a4562f" position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[60, 60, 1]} />
      </Environment>
      <hemisphereLight ref={hemi} args={['#ffeccc', '#6e3f22', 0.5]} />
      <ambientLight intensity={0.12} color="#ffe2b8" />
      <primitive object={target} />
      <directionalLight
        ref={sun}
        target={target}
        position={TARGET.clone().addScaledVector(sunDir(LOOKS.day.elev), 70).toArray()}
        intensity={1.9}
        color="#ffd9a0"
        castShadow={q.shadows || q.bake}
        shadow-mapSize={[size, size]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-camera-left={-72}
        shadow-camera-right={72}
        shadow-camera-top={72}
        shadow-camera-bottom={-72}
        shadow-camera-near={1}
        shadow-camera-far={170}
      />
      {/* soft cool light from the other side, so shaded faces aren't black */}
      <directionalLight ref={fill} position={[-14, 10, -12]} intensity={0.35} color="#bcd4ff" />
    </>
  )
}
