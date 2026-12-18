import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import MarketScene from '../components/market/MarketScene.jsx'
import TouchJoystick from '../components/TouchJoystick.jsx'
import Brand from '../components/Brand.jsx'
import SceneErrorBoundary from '../components/SceneErrorBoundary.jsx'
import { HALL } from '../data/market.js'
import { getSlots } from '../lib/store.js'

const NEAR = 4.5 // metres

// Where a shopper stands to face a stall, just off the walkway.
function standingSpot(slot) {
  const left = slot.side === 'left'
  return { x: slot.x + (left ? 4 : -4), z: slot.z, yaw: left ? Math.PI / 2 : -Math.PI / 2 }
}

export default function MarketPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const slots = useMemo(() => getSlots(), [])
  const inputRef = useRef({ x: 0, y: 0 })
  const [nearest, setNearest] = useState(null)

  // /?stall=A2-L starts the shopper in front of that stall (used after booking).
  const teleport = useMemo(() => {
    const slot = slots.find((s) => s.id === params.get('stall'))
    return slot ? standingSpot(slot) : null
  }, [params, slots])

  const handleMove = (x, z) => {
    let best = null
    let bestDist = NEAR
    for (const slot of slots) {
      const spot = standingSpot(slot)
      const d = Math.hypot(spot.x - x, spot.z - z)
      if (d < bestDist) {
        best = slot
        bestDist = d
      }
    }
    setNearest((prev) => (prev?.id === best?.id ? prev : best))
  }

  const openSlot = (slot) => {
    if (slot.shop) navigate(`/shop/${slot.shop.id}`)
    else navigate(`/book?slot=${slot.id}`)
  }

  return (
    <div className="market">
      <SceneErrorBoundary>
        <MarketScene
          slots={slots}
          inputRef={inputRef}
          teleport={teleport}
          nearestId={nearest?.id}
          onMove={handleMove}
          onSelect={openSlot}
        />
      </SceneErrorBoundary>

      <header className="market__bar">
        <Brand />
        <span className="market__hall">{HALL.name}</span>
        <Link to="/book" className="btn btn--small">
          Book a stall
        </Link>
      </header>

      {nearest ? (
        <div className="near-card">
          <div>
            <strong>{nearest.shop ? nearest.shop.name : `Stall ${nearest.id}`}</strong>
            <p>{nearest.shop ? nearest.shop.tagline : 'This spot is free to book.'}</p>
          </div>
          <button className="btn" onClick={() => openSlot(nearest)}>
            {nearest.shop ? 'Enter shop' : 'Book this spot'}
          </button>
        </div>
      ) : (
        <p className="hint">
          <span className="hint--desktop">Walk with W A S D or the arrow keys. Drag to look around.</span>
          <span className="hint--touch">Use the joystick to walk. Drag to look around.</span>
        </p>
      )}

      <TouchJoystick inputRef={inputRef} />
    </div>
  )
}
