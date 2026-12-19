import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor, Sky, Stars } from '@react-three/drei'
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
import { setGlow, setNight } from './glow.js'
import { preloadModels } from './models.js'

// The finishing effects load only on devices that use them.
const Effects = lazy(() => import('./Effects.jsx'))

// Start fetching the Blender models as soon as this file loads.
preloadModels()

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

// The market's time of day follows the visitor's own clock: morning, day,
// a golden late afternoon, dusk and night, so someone in Lagos at 9 PM and
// someone in New York at 9 PM both see night. At night the lamps and lanterns
// glow, stall signs light up and warm pools of lamplight lie on the ground,
// all without real lights, so phones stay smooth.
// On phones the sun's direction stays put (its shadows are drawn once); only
// the colours change.
const KEYS = [
  // hour of the day (0 to 24, with minutes as a fraction) and the look then
  { h: 0, name: 'night' },
  { h: 5, name: 'night' },
  { h: 6, name: 'dawn' },
  { h: 7.5, name: 'day' },
  { h: 16, name: 'day' },
  { h: 17.3, name: 'golden' },
  { h: 18.4, name: 'dusk' },
  { h: 19.4, name: 'night' },
  { h: 24, name: 'night' },
]
const LOOKS = {
  day: {
    sun: '#ffd9a0', sunI: 1.9, elev: 0.84, sky: '#ffeccc', ground: '#6e3f22', hemiI: 0.5,
    fill: '#bcd4ff', fillI: 0.35, fog: '#f6dfb8', env: 0.55, glow: 1, skyElev: 0.37, night: 0,
  },
  dawn: {
    sun: '#ffc49a', sunI: 1.3, elev: 0.45, sky: '#f3d6d0', ground: '#5a3424', hemiI: 0.42,
    fill: '#b6c4ff', fillI: 0.35, fog: '#eacbbd', env: 0.4, glow: 1.6, skyElev: 0.08, night: 0.15,
  },
  golden: {
    sun: '#ffb36b', sunI: 1.65, elev: 0.5, sky: '#ffd8aa', ground: '#6a3a20', hemiI: 0.45,
    fill: '#b8c8ff', fillI: 0.33, fog: '#f2c79a', env: 0.45, glow: 1.4, skyElev: 0.16, night: 0,
  },
  dusk: {
    sun: '#ff8a5c', sunI: 0.95, elev: 0.3, sky: '#bfa8d8', ground: '#4a2c22', hemiI: 0.44,
    fill: '#9fb4ff', fillI: 0.42, fog: '#b78f95', env: 0.32, glow: 2.6, skyElev: 0.02, night: 0.45,
  },
  // moonlight: cool, dim, from high up; the sky's sun sits below the horizon
  night: {
    sun: '#a9bcff', sunI: 0.38, elev: 0.95, sky: '#2c3d6e', ground: '#1c1410', hemiI: 0.42,
    fill: '#6f86c9', fillI: 0.28, fog: '#141c33', env: 0.16, glow: 3.6, skyElev: -0.25, night: 1,
  },
}
const TARGET = new THREE.Vector3(3, 0, -10) // the middle of the market
const AZIMUTH = Math.atan2(8, 18) // the sun comes from the east-north-east

// Which way the sun (or the moon) is, for a height above the horizon in radians.
function sunDir(elev) {
  return new THREE.Vector3(Math.cos(elev) * Math.cos(AZIMUTH), Math.sin(elev), Math.cos(elev) * Math.sin(AZIMUTH))
}
const MOON_DIR = sunDir(0.62)

// The visitor's own time of day, in hours.
function localHour() {
  const d = new Date()
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600
}

function lookAt(hour) {
  let i = 0
  while (KEYS[i + 1].h < hour) i++
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const k = b.h === a.h ? 0 : (hour - a.h) / (b.h - a.h)
  return { a: LOOKS[a.name], b: LOOKS[b.name], k: k * k * (3 - 2 * k) }
}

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

  const last = useRef(-10)
  const stars = useRef()
  const moon = useRef()

  useFrame(({ clock, scene, camera }) => {
    // the stars and the moon stay far away wherever the shopper walks
    stars.current?.position.copy(camera.position)
    moon.current?.position.copy(camera.position).addScaledVector(MOON_DIR, 150)
    // the light changes slowly: once a second is plenty
    if (clock.elapsedTime - last.current < 1) return
    last.current = clock.elapsedTime
    const { a, b, k } = lookAt(localHour())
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
    const night = num(a.night, b.night, k)
    setNight(night)
    if (stars.current) stars.current.visible = night > 0.4
    if (moon.current) moon.current.visible = night > 0.4
  })

  const size = q.shadowMap || 1024
  return (
    <>
      <color attach="background" args={['#f6dfb8']} />
      <primitive attach="fog" object={fog} />
      <group ref={stars} visible={false}>
        <Stars radius={140} depth={30} count={q.decor ? 2500 : 900} factor={4} saturation={0} fade speed={0.3} />
      </group>
      <mesh ref={moon} visible={false}>
        <sphereGeometry args={[3.2, 24, 16]} />
        <meshBasicMaterial color="#f4efdc" fog={false} toneMapped={false} />
      </mesh>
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
