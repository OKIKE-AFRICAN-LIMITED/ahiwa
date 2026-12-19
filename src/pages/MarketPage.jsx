import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import TouchJoystick from '../components/TouchJoystick.jsx'
import Brand from '../components/Brand.jsx'
import SceneErrorBoundary from '../components/SceneErrorBoundary.jsx'
import SearchSheet from '../components/SearchSheet.jsx'
import SoundButton from '../components/SoundButton.jsx'
import SampleBadge from '../components/SampleBadge.jsx'
import WelcomeOverlay from '../components/WelcomeOverlay.jsx'
import { HALL, STREET_B, standingSpot } from '../data/market.js'
import { detectQuality } from '../lib/quality.js'
import { getBillboards, getSlots } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'
import { loadMarketScene } from '../lib/preload.js'
import { usePageTitle } from '../lib/usePageTitle.js'

// The 3D code (three.js) is the heaviest part of Ahiwa, so it loads only on
// this page. Shop and seller pages open fast without it.
// Other pages start fetching it quietly in the background, so coming back is quick.
const MarketScene = lazy(loadMarketScene)

const NEAR = 4.5 // metres

export default function MarketPage() {
  usePageTitle('')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const version = useMarket()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const slots = useMemo(() => getSlots(), [version])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const billboards = useMemo(() => getBillboards(), [version])
  const quality = useMemo(() => detectQuality(), [])
  const inputRef = useRef({ x: 0, y: 0 })
  const [nearest, setNearest] = useState(null)
  const [place, setPlace] = useState(HALL.name)
  const [searchOpen, setSearchOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const handleReady = useCallback(() => setReady(true), [])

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
    setPlace(x > STREET_B.startX ? STREET_B.name : HALL.name)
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
        <SampleBadge shop={nearest.shop} />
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
      ) : nearest.bookable ? (
        <button className="btn" onClick={() => openSlot(nearest)}>Book it</button>
      ) : null}
    </div>
  )

  return (
    <div className="market">
      <SceneErrorBoundary onBrowse={() => navigate('/shops')}>
        <Suspense fallback={null}>
          <MarketScene
            slots={slots}
            billboards={billboards}
            quality={quality}
            inputRef={inputRef}
            teleport={teleport}
            nearestId={nearest?.id}
            onMove={handleMove}
            onSelect={openSlot}
            onReady={handleReady}
          />
        </Suspense>
      </SceneErrorBoundary>

      {/* Stays over the canvas until the first picture is drawn, then fades away. */}
      <div className={`scene-loading ${ready ? 'scene-loading--done' : ''}`} aria-hidden={ready}>
        <div className="scene-loading__inner">
          <span className="scene-loading__spinner" aria-hidden="true" />
          <span>Opening the market…</span>
          <Link to="/shops" className="small">Or browse the shop list</Link>
        </div>
      </div>

      <header className="market__bar" onPointerDown={(e) => e.stopPropagation()}>
        <Brand />
        <span className="market__hall">{place}</span>
        <button type="button" className="icon-btn" onClick={() => setSearchOpen(true)} aria-label="Search the market" title="Search">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6" stroke="currentColor" strokeWidth="2.2" fill="none" />
            <path d="M15 15l5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </button>
        <Link to="/shops" className="icon-btn" aria-label="List of all shops" title="All shops">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M8 6h12M8 12h12M8 18h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="4" cy="6" r="1.4" fill="currentColor" />
            <circle cx="4" cy="12" r="1.4" fill="currentColor" />
            <circle cx="4" cy="18" r="1.4" fill="currentColor" />
          </svg>
        </Link>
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
      <WelcomeOverlay />
    </div>
  )
}
