import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor, Sky } from '@react-three/drei'
import { useState } from 'react'
import { QUALITY } from '../../lib/quality.js'
import Hall from './Hall.jsx'
import Stall from './Stall.jsx'
import Player from './Player.jsx'
import Crowd from './Crowd.jsx'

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
      <fog attach="fog" args={[SKY, 28, 75]} />
      <Sky sunPosition={[40, 22, 25]} turbidity={6} rayleigh={1.2} />
      <hemisphereLight args={['#fff1d6', '#7a4a2a', 0.85]} />
      <directionalLight
        position={[14, 20, 10]}
        intensity={1.6}
        color="#ffe3b0"
        castShadow={q.shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
      />

      <Hall decor={q.decor} />
      {slots.map((slot) => (
        <Stall key={slot.id} slot={slot} highlighted={slot.id === nearestId} onSelect={onSelect} detail={q.decor} />
      ))}
      <Crowd slots={slots} count={q.crowd} />
      <Player inputRef={inputRef} teleport={teleport} onMove={onMove} />
    </Canvas>
  )
}
