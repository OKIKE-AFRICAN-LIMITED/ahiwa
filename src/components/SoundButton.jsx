import { useEffect, useState } from 'react'
import { ambience, saveSoundWanted, soundWanted } from '../lib/ambience.js'

// Turns the market sounds on and off. Off until the shopper taps it; if they
// turned it on last time, it comes back on with their first tap in the market.
export default function SoundButton() {
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (!soundWanted()) return
    const startOnTap = () => {
      ambience.start()
      setOn(true)
    }
    window.addEventListener('pointerdown', startOnTap, { once: true })
    return () => window.removeEventListener('pointerdown', startOnTap)
  }, [])

  useEffect(() => () => ambience.stop(), [])

  const toggle = (e) => {
    e.stopPropagation()
    if (on) ambience.stop()
    else ambience.start()
    saveSoundWanted(!on)
    setOn(!on)
  }

  return (
    <button
      type="button"
      className="icon-btn"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Mute market sounds' : 'Play market sounds'}
      title={on ? 'Mute market sounds' : 'Play market sounds'}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        {on ? (
          <path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        )}
      </svg>
    </button>
  )
}
