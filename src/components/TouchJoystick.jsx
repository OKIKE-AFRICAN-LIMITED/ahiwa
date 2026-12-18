import { useRef, useState } from 'react'

const RADIUS = 48

// On-screen joystick for phones. Writes { x, y } in the range -1..1
// into the shared inputRef ref that the Player reads every frame.
export default function TouchJoystick({ inputRef }) {
  const base = useRef(null)
  const [knob, setKnob] = useState({ x: 0, y: 0 })

  const update = (e) => {
    const rect = base.current.getBoundingClientRect()
    let dx = e.clientX - (rect.left + rect.width / 2)
    let dy = e.clientY - (rect.top + rect.height / 2)
    const len = Math.hypot(dx, dy)
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS
      dy = (dy / len) * RADIUS
    }
    setKnob({ x: dx, y: dy })
    inputRef.current = { x: dx / RADIUS, y: -dy / RADIUS }
  }

  const reset = () => {
    setKnob({ x: 0, y: 0 })
    inputRef.current = { x: 0, y: 0 }
  }

  return (
    <div
      ref={base}
      className="joystick"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        update(e)
      }}
      onPointerMove={(e) => e.buttons && update(e)}
      onPointerUp={reset}
      onPointerCancel={reset}
      aria-label="Move"
    >
      <div className="joystick__knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  )
}
