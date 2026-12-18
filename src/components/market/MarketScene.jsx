import { Canvas } from '@react-three/fiber'
import { Sky } from '@react-three/drei'
import Hall from './Hall.jsx'
import Stall from './Stall.jsx'
import Player from './Player.jsx'

export default function MarketScene({ slots, inputRef, teleport, nearestId, onMove, onSelect }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]} // keeps phones fast
      camera={{ fov: 70, near: 0.1, far: 200 }}
      className="market-canvas"
    >
      <color attach="background" args={['#f3e3c7']} />
      <fog attach="fog" args={['#f3e3c7', 25, 70]} />
      <Sky sunPosition={[30, 40, 10]} />
      <hemisphereLight args={['#fff7e6', '#8a6a4a', 0.7]} />
      <directionalLight position={[10, 18, 8]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]} />

      <Hall />
      {slots.map((slot) => (
        <Stall key={slot.id} slot={slot} highlighted={slot.id === nearestId} onSelect={onSelect} />
      ))}
      <Player inputRef={inputRef} teleport={teleport} onMove={onMove} />
    </Canvas>
  )
}
