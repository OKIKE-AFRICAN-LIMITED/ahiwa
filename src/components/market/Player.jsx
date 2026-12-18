import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { HALL } from '../../data/market.js'

const SPEED = 4.5 // metres per second
const EYE = 1.65
const LOOK_SPEED = 0.005

// First-person walking: WASD / arrow keys on a computer, the on-screen
// joystick on a phone, and drag anywhere on the scene to turn.
export default function Player({ inputRef, teleport, onMove }) {
  const { camera, gl } = useThree()
  const pos = useRef(new THREE.Vector3(0, EYE, HALL.entranceZ))
  const yaw = useRef(0)
  const pitch = useRef(-0.05)
  const keys = useRef(new Set())
  const lastReport = useRef(0)

  // keyboard
  useEffect(() => {
    const down = (e) => keys.current.add(e.key.toLowerCase())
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

    const dir = new THREE.Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
    const right = new THREE.Vector3(Math.cos(yaw.current), 0, -Math.sin(yaw.current))
    const step = dir.multiplyScalar(forward).add(right.multiplyScalar(strafe))
    if (step.lengthSq() > 1) step.normalize()
    pos.current.addScaledVector(step, SPEED * Math.min(delta, 0.1))

    // stay inside the hall
    const hx = HALL.width / 2 - 0.8
    pos.current.x = THREE.MathUtils.clamp(pos.current.x, -hx, hx)
    pos.current.z = THREE.MathUtils.clamp(pos.current.z, -HALL.length / 2 + 0.8, HALL.entranceZ)

    camera.position.copy(pos.current)
    camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ')

    if (state.clock.elapsedTime - lastReport.current > 0.2) {
      lastReport.current = state.clock.elapsedTime
      onMove?.(pos.current.x, pos.current.z)
    }
  })

  return null
}
