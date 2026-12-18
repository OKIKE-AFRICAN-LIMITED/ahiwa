import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import TouchJoystick from '../components/TouchJoystick.jsx'
import Brand from '../components/Brand.jsx'
import SceneErrorBoundary from '../components/SceneErrorBoundary.jsx'
import SearchSheet from '../components/SearchSheet.jsx'
import SoundButton from '../components/SoundButton.jsx'
import { HALL } from '../data/market.js'
import { detectQuality } from '../lib/quality.js'
import { getSlots } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'

// The 3D code (three.js) is the heaviest part of Ahiwa, so it loads only on
// this page. Shop and seller pages open fast without it.
const MarketScene = lazy(() => import('../components/market/MarketScene.jsx'))

const NEAR = 4.5 // metres

// Where a shopper stands to face a stall, just off the walkway.
function standingSpot(slot) {
  const left = slot.side === 'left'
  return { x: slot.x + (left ? 4 : -4), z: slot.z, yaw: left ? Math.PI / 2 : -Math.PI / 2 }
}

export default function MarketPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const version = useMarket()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const slots = useMemo(() => getSlots(), [version])
  const quality = useMemo(() => detectQuality(), [])
  const inputRef = useRef({ x: 0, y: 0 })
  const [nearest, setNearest] = useState(null)
  const [searchOpen, setSearchOpen] = useState(false)

  // /?stall=A2-L starts the shopper in front of that stall (after booking,
  // leaving a shop, or "Walk there" in search). t makes a repeat jump work.
  const stallParam = params.get('stall')
  const jumpParam = params.get('t')
  const teleport = useMemo(() => {
    const slot = slots.find((s) => s.id === stallParam)
    return slot ? { ...standingSpot(slot), key: jumpParam } : null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stallParam, jumpParam])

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
    setNearest((prev) => (prev?.id === best?.id && prev?.shop === best?.shop ? prev : best))
  }

  const openSlot = (slot) => {
    if (slot.shop) navigate(`/shop/${slot.shop.id}`)
    else if (slot.tier === 'premium') setNearest(slot)
    else navigate(`/book?slot=${slot.id}`)
  }

  const walkTo = useCallback(
    (slotId) => {
      setSearchOpen(false)
      setParams({ stall: slotId, t: String(Date.now()) }, { replace: true })
    },
    [setParams],
  )
  const closeSearch = useCallback(() => setSearchOpen(false), [])

  const nearCard = nearest && (
    <div className="near-card" onPointerDown={(e) => e.stopPropagation()}>
      <div>
        <strong>{nearest.shop ? nearest.shop.name : nearest.tier === 'premium' ? 'Premium spot' : `Free stall ${nearest.id}`}</strong>
        <p>
          {nearest.shop
            ? nearest.shop.tagline || `${nearest.shop.products.length} items for sale`
            : nearest.tier === 'premium'
              ? 'Spots by the entrance open later as paid stalls.'
              : 'This spot is free to book while Ahiwa launches.'}
        </p>
      </div>
      {nearest.shop ? (
        <button className="btn" onClick={() => openSlot(nearest)}>Enter shop</button>
      ) : nearest.tier === 'basic' ? (
        <button className="btn" onClick={() => openSlot(nearest)}>Book it</button>
      ) : null}
    </div>
  )

  return (
    <div className="market">
      <SceneErrorBoundary onBrowse={() => setSearchOpen(true)}>
        <Suspense fallback={<div className="scene-loading">Opening the market…</div>}>
          <MarketScene
            slots={slots}
            quality={quality}
            inputRef={inputRef}
            teleport={teleport}
            nearestId={nearest?.id}
            onMove={handleMove}
            onSelect={openSlot}
          />
        </Suspense>
      </SceneErrorBoundary>

      <header className="market__bar" onPointerDown={(e) => e.stopPropagation()}>
        <Brand />
        <span className="market__hall">{HALL.name}</span>
        <button type="button" className="icon-btn" onClick={() => setSearchOpen(true)} aria-label="Search the market" title="Search">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6" stroke="currentColor" strokeWidth="2.2" fill="none" />
            <path d="M15 15l5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
        <SoundButton />
        <Link to="/sell" className="btn btn--small">Sell here</Link>
      </header>

      {nearCard || (
        <p className="hint">
          <span className="hint--desktop">Walk with W A S D or the arrow keys. Drag to look around.</span>
          <span className="hint--touch">Joystick to walk, drag to look. Tap 🔍 to find a shop.</span>
        </p>
      )}

      <TouchJoystick inputRef={inputRef} />
      <SearchSheet open={searchOpen} onClose={closeSearch} onWalkTo={walkTo} />
    </div>
  )
}
