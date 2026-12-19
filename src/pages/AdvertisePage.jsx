import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import SellerSignUp from '../components/SellerSignUp.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { BILLBOARD_SPOTS } from '../data/market.js'
import { billboardPhoto } from '../lib/image.js'
import {
  cancelBillboardRequest,
  getAuth,
  getBillboardBookedDates,
  getMyBillboardRequests,
  getSeller,
  requestBillboard,
} from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'
import { usePageTitle } from '../lib/usePageTitle.js'

const STATUS = {
  pending: 'Waiting for Ahiwa',
  approved: 'Approved',
  rejected: 'Turned down',
  cancelled: 'Cancelled',
  removed: 'Taken down',
}

// Today in Lagos, as YYYY-MM-DD: booking days start and end on Lagos time.
function lagosToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date())
}

function addDays(iso, days) {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function showDate(iso) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

// Businesses book a billboard in the 3D market: pick a board and dates,
// upload a design, and Ahiwa approves it before it shows.
export default function AdvertisePage() {
  usePageTitle('Advertise on a billboard')
  useMarket()
  const auth = getAuth()
  const seller = getSeller()
  const [booked, setBooked] = useState([])
  const [mine, setMine] = useState([])
  const [version, setVersion] = useState(0)
  const reload = () => setVersion((v) => v + 1)

  useEffect(() => {
    if (!auth.remote || !auth.ready) return undefined
    let live = true
    getBillboardBookedDates()
      .then((rows) => live && setBooked(rows))
      .catch(() => {})
    if (seller)
      getMyBillboardRequests()
        .then((rows) => live && setMine(rows))
        .catch(() => {})
    return () => {
      live = false
    }
  }, [auth.remote, auth.ready, seller?.id, version]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="page">
      <Brand />
      <h1>Advertise on a billboard</h1>
      <p className="muted">
        Put your business on one of the big boards in the 3D market. Pick a board and the days you want, upload your
        design, and Ahiwa checks it and agrees the price with you on WhatsApp. It goes up once it’s approved and paid.
      </p>

      {!auth.remote ? (
        <p className="card muted">Billboard bookings open once the market database is connected.</p>
      ) : !seller ? (
        <>
          <p>First, sign in or make an account. It’s the same account sellers use.</p>
          <SellerSignUp />
        </>
      ) : (
        <>
          <RequestForm seller={seller} booked={booked} onSent={reload} />
          {mine.length > 0 && <MyRequests rows={mine} onChange={reload} />}
        </>
      )}

      <p className="small">
        <Link to="/">Back to the market</Link>
      </p>
      <SiteFooter />
    </main>
  )
}

function RequestForm({ seller, booked, onSent }) {
  const today = lagosToday()
  const [form, setForm] = useState({
    spotId: BILLBOARD_SPOTS[0].id,
    business: '',
    whatsapp: seller.phone ? `+${seller.phone}` : '',
    link: '',
    start: today,
    end: addDays(today, 6),
    note: '',
  })
  const [design, setDesign] = useState(null) // { blob, url }
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  useEffect(() => () => design && URL.revokeObjectURL(design.url), [design])

  const takenHere = useMemo(() => booked.filter((b) => b.spotId === form.spotId), [booked, form.spotId])
  const clash = takenHere.find((b) => b.start <= form.end && b.end >= form.start)

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    try {
      if (file.size > 15 * 1024 * 1024) throw new Error('That picture is very large. Please pick one under 15 MB.')
      const blob = await billboardPhoto(file, 1600)
      setDesign({ blob, url: URL.createObjectURL(blob) })
    } catch (err) {
      setError(err.message)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!design) return setError('Please add your design.')
    if (form.business.trim().length < 2) return setError('Please enter your business name.')
    if (form.end < form.start) return setError('The last day must be on or after the first day.')
    setBusy(true)
    try {
      await requestBillboard({ ...form, design: design.blob })
      setSent(true)
      setDesign(null)
      setForm({ ...form, note: '', link: '' })
      onSent()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form card" onSubmit={submit}>
      <h2>Book a board</h2>
      {sent && (
        <p className="saved">
          Request sent. Ahiwa will message you on WhatsApp about the price. Your design goes up once it’s approved
          and paid.
        </p>
      )}
      <label>
        Board
        <select value={form.spotId} onChange={set('spotId')}>
          {BILLBOARD_SPOTS.map((spot) => (
            <option key={spot.id} value={spot.id}>
              {spot.name}
            </option>
          ))}
        </select>
        {takenHere.length > 0 && (
          <small className="muted">
            Already booked: {takenHere.map((b) => `${showDate(b.start)} to ${showDate(b.end)}`).join('; ')}
          </small>
        )}
      </label>

      <div className="row">
        <label>
          First day
          <input type="date" min={today} max={addDays(today, 180)} value={form.start} onChange={set('start')} required />
        </label>
        <label>
          Last day
          <input type="date" min={form.start} max={addDays(form.start, 92)} value={form.end} onChange={set('end')} required />
        </label>
      </div>
      {clash && (
        <p className="error">
          This board is already booked from {showDate(clash.start)} to {showDate(clash.end)}. Pick other days or
          another board.
        </p>
      )}

      <label>
        Your design
        <small className="muted">
          A picture twice as wide as it is tall, such as 1600 × 800 pixels. JPG or PNG. Bigger pictures are cropped
          from the middle to fit the board.
        </small>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} />
      </label>
      {design && <img src={design.url} alt="Your design, as it will show on the board" className="design-preview" />}

      <label>
        Business name
        <input value={form.business} onChange={set('business')} maxLength={60} required />
      </label>
      <label>
        WhatsApp number
        <small className="muted">Ahiwa messages you here about the price.</small>
        <input type="tel" value={form.whatsapp} onChange={set('whatsapp')} required />
      </label>
      <label>
        Link <small className="muted">(optional: opens when shoppers tap your board)</small>
        <input type="url" value={form.link} onChange={set('link')} placeholder="https://" maxLength={300} />
      </label>
      <label>
        Note to Ahiwa <small className="muted">(optional)</small>
        <textarea value={form.note} onChange={set('note')} maxLength={300} rows={2} />
      </label>

      {error && <p className="error">{error}</p>}
      <button className="btn" type="submit" disabled={busy || !!clash}>
        {busy ? 'Sending…' : 'Send request'}
      </button>
      <p className="muted small">
        Designs must be your own or yours to use, and suitable for everyone. Ahiwa can turn down or take down any
        design.
      </p>
    </form>
  )
}

function MyRequests({ rows, onChange }) {
  const [error, setError] = useState('')
  const names = Object.fromEntries(BILLBOARD_SPOTS.map((s) => [s.id, s.name]))
  const cancel = async (id) => {
    setError('')
    try {
      await cancelBillboardRequest(id)
      onChange()
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <section className="card">
      <h2>Your requests</h2>
      {error && <p className="error">{error}</p>}
      <ul className="request-list">
        {rows.map((r) => (
          <li key={r.id}>
            {r.imageUrl && <img src={r.imageUrl} alt="" className="design-thumb" />}
            <div>
              <strong>{r.business}</strong>
              <p className="muted small">
                {names[r.spotId] ?? r.spotId} · {showDate(r.start)} to {showDate(r.end)}
              </p>
              <p className="small">
                <span className={`status status--${r.status}`}>{STATUS[r.status] ?? r.status}</span>
                {r.reviewNote && <span className="muted"> · {r.reviewNote}</span>}
              </p>
              {r.status === 'pending' && (
                <button type="button" className="btn btn--ghost btn--small" onClick={() => cancel(r.id)}>
                  Cancel request
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
