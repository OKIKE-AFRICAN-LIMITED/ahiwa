import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor, Sky } from '@react-three/drei'
import { Suspense, lazy, useRef, useState } from 'react'
import { QUALITY } from '../../lib/quality.js'
import Hall from './Hall.jsx'
import Stall from './Stall.jsx'
import Player from './Player.jsx'
import People from './People.jsx'
import SecondStreet from './SecondStreet.jsx'
import Surroundings, { GroundShade } from './Surroundings.jsx'
import Billboards from './Billboards.jsx'

// The finishing effects load only on devices that use them.
const Effects = lazy(() => import('./Effects.jsx'))

const SKY = '#f6dfb8'

export default function MarketScene({ slots, billboards = [], quality = 'high', inputRef, teleport, nearestId, onMove, onSelect, onReady }) {
  const q = QUALITY[quality] ?? QUALITY.high
  const [dpr, setDpr] = useState(q.dpr[1])

  return (
    <Canvas
      shadows={q.shadows}
      dpr={dpr}
      gl={{ antialias: q.antialias, powerPreference: 'high-performance' }}
      camera={{ fov: 70, near: 0.1, far: 160 }}
      className="market-canvas"
      // Two animation frames after the scene is set up, the first picture is on screen.
      onCreated={() => requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()))}
    >
      {/* If the frame rate drops, lower the resolution; raise it again when there's room. */}
      <PerformanceMonitor
        onDecline={() => setDpr(q.dpr[0])}
        onIncline={() => setDpr(q.dpr[1])}
        flipflops={3}
        onFallback={() => setDpr(1)}
      />
      <color attach="background" args={[SKY]} />
      <fog attach="fog" args={[SKY, 34, 110]} />
      {/* late-afternoon sun: warm, low enough for long soft shadows */}
      <Sky sunPosition={[45, 18, 20]} turbidity={7} rayleigh={1.4} mieCoefficient={0.006} mieDirectionalG={0.85} />
      {/* soft light from all round: a warm sky, a bright sun patch and the red earth,
          drawn once into a light map. Gives the painted surfaces gentle, natural shading. */}
      <Environment frames={1} resolution={q.decor ? 256 : 64} environmentIntensity={0.55}>
        <Lightformer form="rect" intensity={1.6} color="#ffe6c0" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="circle" intensity={5} color="#ffd59a" position={[30, 14, 12]} scale={8} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.9} color="#bcd4ff" position={[-30, 8, -12]} scale={[30, 10, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.6} color="#a4562f" position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[60, 60, 1]} />
      </Environment>
      <hemisphereLight args={['#ffeccc', '#6e3f22', 0.5]} />
      <ambientLight intensity={0.12} color="#ffe2b8" />
      <directionalLight
        position={[18, 22, 8]}
        intensity={1.9}
        color="#ffd9a0"
        castShadow={q.shadows}
        shadow-mapSize={[q.shadowMap || 1024, q.shadowMap || 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-camera-near={1}
        shadow-camera-far={100}
      />
      {/* soft cool light from the other side, so shaded faces aren't black */}
      <directionalLight position={[-14, 10, -12]} intensity={0.35} color="#bcd4ff" />

      <Hall decor={q.decor} />
      <SecondStreet decor={q.decor} />
      <Surroundings decor={q.decor} />
      <Billboards boards={billboards} />
      <GroundShade slots={slots} />
      {['main', 'second-street'].map((street) => (
        <StreetStalls key={street} street={street} cull={!q.decor}>
          {slots
            .filter((slot) => (slot.street ?? 'main') === street)
            .map((slot) => (
              <Stall key={slot.id} slot={slot} highlighted={slot.id === nearestId} onSelect={onSelect} detail={q.decor} />
            ))}
        </StreetStalls>
      ))}
      <People slots={slots} count={q.crowd} blobShadows={!q.shadows} />
      <Player inputRef={inputRef} teleport={teleport} onMove={onMove} />
      {q.effects && (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
    </Canvas>
  )
}

// On phones, a street's stalls are drawn only when the shopper could see
// them: Second Street from the square or the street itself, the hall's
// stalls unless the shopper is deep in Second Street. Fences hide the rest.
function StreetStalls({ street, cull, children }) {
  const ref = useRef()
  useFrame(({ camera }) => {
    if (!cull || !ref.current) return
    const { x, z } = camera.position
    ref.current.visible = street === 'main' ? x < 24 : z < 0 || x > 6
  })
  return <group ref={ref}>{children}</group>
}
