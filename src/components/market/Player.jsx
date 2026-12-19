import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { BOUNDS, HALL, OBSTACLES, SLOTS, WALLS, facing } from '../../data/market.js'

const SPEED = 4.5 // metres per second
const EYE = 1.65
const LOOK_SPEED = 0.005
// A stall's solid footprint, in metres from its centre: goods spread out in
// front, the plank wall behind, and its width either side.
const STALL_FRONT = 2.7
const STALL_BACK = 1.4
const STALL_HALF = 2.6

// First-person walking: WASD / arrow keys on a computer, the on-screen
// joystick on a phone, and drag anywhere on the scene to turn.
export default function Player({ inputRef, teleport, onMove }) {
  const { camera, gl } = useThree()
  const pos = useRef(new THREE.Vector3(0, EYE, HALL.entranceZ - 1))
  const dir = useRef(new THREE.Vector3())
  const right = useRef(new THREE.Vector3())
  const yaw = useRef(0)
  const pitch = useRef(-0.05)
  const keys = useRef(new Set())
  const lastReport = useRef(0)

  // keyboard
  useEffect(() => {
    const down = (e) => {
      if (e.target?.closest?.('input, textarea, select')) return // typing in a search box, not walking
      keys.current.add(e.key.toLowerCase())
    }
    const up = (e) => keys.current.delete(e.key.toLowerCase())
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  // drag to look
  useEffect(() => {
    const el = gl.domElement
    let dragging = null
    const start = (e) => {
      dragging = { x: e.clientX, y: e.clientY }
    }
    const move = (e) => {
      if (!dragging) return
      yaw.current -= (e.clientX - dragging.x) * LOOK_SPEED
      pitch.current = THREE.MathUtils.clamp(pitch.current - (e.clientY - dragging.y) * LOOK_SPEED, -0.6, 0.4)
      dragging = { x: e.clientX, y: e.clientY }
    }
    const end = () => {
      dragging = null
    }
    el.addEventListener('pointerdown', start)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      el.removeEventListener('pointerdown', start)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [gl])

  // jump to a stall when asked
  useEffect(() => {
    if (!teleport) return
    pos.current.set(teleport.x, EYE, teleport.z)
    yaw.current = teleport.yaw
    pitch.current = -0.05
  }, [teleport])

  useFrame((state, delta) => {
    const k = keys.current
    let forward = inputRef.current.y
    let strafe = inputRef.current.x
    if (k.has('w') || k.has('arrowup')) forward += 1
    if (k.has('s') || k.has('arrowdown')) forward -= 1
    if (k.has('a')) strafe -= 1
    if (k.has('d')) strafe += 1
    if (k.has('arrowleft')) yaw.current += 2 * delta
    if (k.has('arrowright')) yaw.current -= 2 * delta

    // reuse the same vectors every frame so phones don't pause to clean up memory
    const step = dir.current.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current)).multiplyScalar(forward)
    step.add(right.current.set(Math.cos(yaw.current), 0, -Math.sin(yaw.current)).multiplyScalar(strafe))
    if (step.lengthSq() > 1) step.normalize()
    pos.current.addScaledVector(step, SPEED * Math.min(delta, 0.1))

    // stay inside the market: the hall and Second Street
    pos.current.x = THREE.MathUtils.clamp(pos.current.x, BOUNDS.minX, BOUNDS.maxX)
    pos.current.z = THREE.MathUtils.clamp(pos.current.z, BOUNDS.minZ, BOUNDS.maxZ)

    // fences are solid boxes: push the shopper out the shortest way
    for (const w of WALLS) {
      const p = pos.current
      if (p.x <= w.x1 || p.x >= w.x2 || p.z <= w.z1 || p.z >= w.z2) continue
      const push = [
        [p.x - w.x1, () => (p.x = w.x1)],
        [w.x2 - p.x, () => (p.x = w.x2)],
        [p.z - w.z1, () => (p.z = w.z1)],
        [w.z2 - p.z, () => (p.z = w.z2)],
      ].sort((a, b) => a[0] - b[0])
      push[0][1]()
    }

    // stalls are solid: push the shopper out the shortest way, measured in the
    // stall's own frame (front towards its walkway, across its width)
    for (const slot of SLOTS) {
      const f = facing(slot)
      const dx = pos.current.x - slot.x
      const dz = pos.current.z - slot.z
      const front = dx * f.x + dz * f.z // towards the walkway
      const across = dx * f.z - dz * f.x
      if (front >= STALL_FRONT || front <= -STALL_BACK || Math.abs(across) >= STALL_HALF) continue
      const options = [
        [STALL_FRONT - front, STALL_FRONT, across],
        [front + STALL_BACK, -STALL_BACK, across],
        [STALL_HALF - Math.abs(across), front, Math.sign(across || 1) * STALL_HALF],
      ].sort((a, b) => a[0] - b[0])
      const [, nf, na] = options[0]
      pos.current.x = slot.x + f.x * nf + f.z * na
      pos.current.z = slot.z + f.z * nf - f.x * na
    }

    // the tree seat, umbrellas and gate pillars are round: push straight out
    for (const o of OBSTACLES) {
      const dx = pos.current.x - o.x
      const dz = pos.current.z - o.z
      const d = Math.hypot(dx, dz)
      if (d >= o.r || d === 0) continue
      pos.current.x = o.x + (dx / d) * o.r
      pos.current.z = o.z + (dz / d) * o.r
    }

    camera.position.copy(pos.current)
    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ')

    if (state.clock.elapsedTime - lastReport.current > 0.2) {
      lastReport.current = state.clock.elapsedTime
      onMove?.(pos.current.x, pos.current.z)
    }
  })

  return null
}
