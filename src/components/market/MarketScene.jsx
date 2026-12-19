import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor, Sky } from '@react-three/drei'
import { useState } from 'react'
import { QUALITY } from '../../lib/quality.js'
import Hall from './Hall.jsx'
import Stall from './Stall.jsx'
import Player from './Player.jsx'
import People from './People.jsx'

const SKY = '#f6dfb8'

export default function MarketScene({ slots, quality = 'high', inputRef, teleport, nearestId, onMove, onSelect, onReady }) {
  const q = QUALITY[quality] ?? QUALITY.high
  const [dpr, setDpr] = useState(q.dpr[1])

  return (
    <Canvas
      shadows={q.shadows}
      dpr={dpr}
      gl={{ antialias: q.antialias, powerPreference: 'high-performance' }}
      camera={{ fov: 70, near: 0.1, far: 120 }}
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
      <fog attach="fog" args={[SKY, 30, 90]} />
      {/* late-afternoon sun: warm, low enough for long soft shadows */}
      <Sky sunPosition={[45, 18, 20]} turbidity={7} rayleigh={1.4} mieCoefficient={0.006} mieDirectionalG={0.85} />
      <hemisphereLight args={['#ffeccc', '#6e3f22', 0.75]} />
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
      {slots.map((slot) => (
        <Stall key={slot.id} slot={slot} highlighted={slot.id === nearestId} onSelect={onSelect} detail={q.decor} />
      ))}
      <People slots={slots} count={q.crowd} blobShadows={!q.shadows} />
      <Player inputRef={inputRef} teleport={teleport} onMove={onMove} />
    </Canvas>
  )
}
