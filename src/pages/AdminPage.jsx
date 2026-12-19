import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { usePageTitle } from '../lib/usePageTitle.js'
import { formatPhone, formatPrice, getAuth, isAdmin } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'
import {
  loadAdminData,
  reviewSection,
  reviewStreetName,
  setBillboardPicture,
  setShopStatus,
  updateBillboard,
  updateStall,
  updateStreet,
  waitlistCsv,
} from '../lib/admin.js'
import { BILLBOARD_SPOTS, SHOP_COLORS } from '../data/market.js'

const TABS = [
  ['overview', 'Overview'],
  ['requests', 'Requests'],
  ['shops', 'Shops'],
  ['stalls', 'Stalls'],
  ['streets', 'Streets'],
  ['billboards', 'Billboards'],
  ['people', 'People'],
  ['waitlist', 'Waitlist'],
]

// The admin page: approve sections and street names, look after shops and
// stalls, and see who has signed up. Only admins see anything here; the
// database refuses everyone else.
export default function AdminPage() {
  usePageTitle('Admin')
  useMarket()
  const auth = getAuth()
  const admin = isAdmin()

  if (!auth.ready) {
    return (
      <main className="page">
        <Brand />
        <p className="muted">Opening the admin page…</p>
      </main>
    )
  }

  if (!auth.remote) {
    return (
      <main className="page">
        <Brand />
        <h1>Admin</h1>
        <p className="muted">The market database isn’t connected right now, so the admin page can’t open. Try again in a moment.</p>
        <SiteFooter />
      </main>
    )
  }

  if (!admin) {
    return (
      <main className="page">
        <Brand />
        <h1>This page is for Ahiwa admins</h1>
        <p className="muted">
          {auth.signedIn
            ? `You’re signed in as ${auth.email}, which isn’t an admin account.`
            : 'Sign in with an admin account to open it.'}
        </p>
        <Link to="/sell" className="btn">{auth.signedIn ? 'Go to your seller page' : 'Sign in'}</Link>
        <SiteFooter />
      </main>
    )
  }

  return <AdminHome email={auth.email} />
}

function AdminHome({ email }) {
  const [tab, setTab] = useState('overview')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await loadAdminData())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // First load when the page opens (loading already starts as true).
  useEffect(() => {
    let gone = false
    loadAdminData()
      .then((d) => !gone && setData(d))
      .catch((err) => !gone && setError(err.message))
      .finally(() => !gone && setLoading(false))
    return () => {
      gone = true
    }
  }, [])

  // Runs a change, shows what happened, then reloads the lists.
  const act = useCallback(
    async (fn, done) => {
      setNotice('')
      setError('')
      try {
        await fn()
        setNotice(done)
        await load()
      } catch (err) {
        setError(err.message)
      }
    },
    [load],
  )

  const people = useMemo(() => new Map((data?.people ?? []).map((p) => [p.id, p])), [data])
  const pendingSections = data?.sections.filter((s) => s.status === 'pending') ?? []
  const pendingNames = data?.streetNames.filter((n) => n.status === 'pending') ?? []
  const requests = pendingSections.length + pendingNames.length

  return (
    <main className="page admin">
      <Brand />
      <div className="card__row">
        <h1>Admin</h1>
        <button type="button" className="btn btn--ghost btn--small" onClick={load} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>
      <p className="muted small">Signed in as {email}</p>

      <div className="chips admin__tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`chip ${tab === id ? 'chip--on' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
            {id === 'requests' && requests > 0 ? ` (${requests})` : ''}
          </button>
        ))}
      </div>

      {notice && <p className="saved">{notice}</p>}
      {error && <p className="error">{error}</p>}
      {!data && loading && <p className="muted">Loading the market…</p>}

      {data && tab === 'overview' && <Overview data={data} requests={requests} onOpen={setTab} />}
      {data && tab === 'requests' && (
        <Requests sections={pendingSections} names={pendingNames} data={data} people={people} act={act} />
      )}
      {data && tab === 'shops' && <Shops shops={data.shops} people={people} act={act} />}
      {data && tab === 'stalls' && <Stalls data={data} people={people} act={act} />}
      {data && tab === 'streets' && <Streets data={data} act={act} />}
      {data && tab === 'billboards' && <Billboards boards={data.billboards} act={act} />}
      {data && tab === 'people' && <People people={data.people} shops={data.shops} />}
      {data && tab === 'waitlist' && <Waitlist rows={data.waitlist} />}

      <Link to="/sell" className="btn btn--ghost">Back to your seller page</Link>
      <SiteFooter />
    </main>
  )
}

// ---------- overview ----------

function Overview({ data, requests, onOpen }) {
  const realShops = data.shops.filter((s) => !s.is_sample)
  const sellers = data.people.filter((p) => p.role === 'seller' || p.role === 'admin')
  const taken = new Set(data.shops.filter((s) => s.stall_id).map((s) => s.stall_id))
  const freeStalls = data.stalls.filter((s) => s.is_bookable && s.tier === 'basic' && !taken.has(s.id)).length
  const stats = [
    ['Requests waiting', requests, 'requests'],
    ['Seller shops', realShops.length, 'shops'],
    ['Sellers', sellers.length, 'people'],
    ['Free stalls left', freeStalls, 'stalls'],
    ['Accounts', data.people.length, 'people'],
    ['On the waitlist', data.waitlist.length, 'waitlist'],
  ]
  return (
    <>
      <ul className="admin__stats">
        {stats.map(([label, value, tab]) => (
          <li key={label}>
            <button type="button" onClick={() => onOpen(tab)}>
              <strong>{value}</strong>
              <span>{label}</span>
            </button>
          </li>
        ))}
      </ul>
      {freeStalls === 0 && (
        <p className="draft-note">
          Every free stall is taken, so new sellers can’t book. Open more stalls on the Stalls tab.
        </p>
      )}
      <h2>Newest seller shops</h2>
      {realShops.length === 0 ? (
        <p className="muted">No seller has opened a shop yet.</p>
      ) : (
        <ul className="my-shops">
          {realShops.slice(0, 5).map((s) => (
            <li key={s.id} className="my-shop" style={{ '--shop': s.color }}>
              <div>
                <strong>{s.name}</strong>
                <small>
                  Stall {s.stall_id ?? 'none'} · {s.owner_name || 'no name'} · {when(s.created_at)}
                </small>
              </div>
              <Link to={`/shop/${s.id}`} className="btn btn--ghost btn--small">Open</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// ---------- requests ----------

function Requests({ sections, names, data, people, act }) {
  if (sections.length === 0 && names.length === 0) {
    return <p className="muted">No section or street name requests are waiting. New ones from sellers show here.</p>
  }
  const streetLabel = (id) => data.streets.find((s) => s.id === id)?.default_name ?? id
  return (
    <>
      {sections.length > 0 && <h2>New sections</h2>}
      {sections.map((s) => (
        <SectionRequest key={s.id} section={s} who={people.get(s.created_by)} act={act} />
      ))}
      {names.length > 0 && <h2>Street names</h2>}
      {names.map((n) => (
        <StreetNameRequest key={n.id} row={n} street={streetLabel(n.street_id)} who={people.get(n.sponsor_id)} act={act} />
      ))}
    </>
  )
}

function SectionRequest({ section, who, act }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (approve) => {
    setBusy(true)
    await act(
      () => reviewSection(section.id, approve, note.trim()),
      approve ? `${section.name} section approved, with its first street.` : `${section.name} section turned down.`,
    )
    setBusy(false)
  }
  return (
    <section className="card admin__item">
      <strong>{section.name}</strong>
      <p className="muted small">
        Asked by {personLabel(who)} · {when(section.created_at)}
      </p>
      {section.request_note && <p className="small">“{section.request_note}”</p>}
      <label className="admin__note">
        Note to the seller <span className="muted">(optional)</span>
        <input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className="row">
        <button type="button" className="btn btn--small" disabled={busy} onClick={() => run(true)}>Approve</button>
        <button type="button" className="btn btn--ghost btn--danger btn--small" disabled={busy} onClick={() => run(false)}>
          Turn down
        </button>
      </div>
    </section>
  )
}

function StreetNameRequest({ row, street, who, act }) {
  const [paymentRef, setPaymentRef] = useState(row.payment_ref ?? '')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (approve) => {
    setBusy(true)
    await act(
      () => reviewStreetName(row.id, approve, paymentRef, note.trim()),
      approve
        ? `${street} now shows as ${row.display_name} for ${months(row.billing_months)}.`
        : `The name ${row.display_name} was turned down.`,
    )
    setBusy(false)
  }
  return (
    <section className="card admin__item">
      <strong>
        {street} → {row.display_name}
      </strong>
      <p className="muted small">
        Asked by {personLabel(who)} · {when(row.created_at)}
      </p>
      <p className="small">
        {months(row.billing_months)} at {formatPrice(row.monthly_price)} a month
        {row.discount_percent ? `, ${row.discount_percent}% off` : ''}. Due: <strong>{formatPrice(row.amount_due)}</strong>
      </p>
      <label className="admin__note">
        Payment reference <span className="muted">(from the receipt)</span>
        <input value={paymentRef} maxLength={120} onChange={(e) => setPaymentRef(e.target.value)} />
      </label>
      <label className="admin__note">
        Note to the seller <span className="muted">(optional)</span>
        <input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
      </label>
      <p className="muted small">Approve only once the payment has arrived. The name starts showing straight away.</p>
      <div className="row">
        <button type="button" className="btn btn--small" disabled={busy} onClick={() => run(true)}>
          Paid, turn it on
        </button>
        <button type="button" className="btn btn--ghost btn--danger btn--small" disabled={busy} onClick={() => run(false)}>
          Turn down
        </button>
      </div>
    </section>
  )
}

// ---------- shops ----------

const SHOP_STATUS = {
  active: 'Open',
  hidden: 'Hidden',
  suspended: 'Suspended',
}

function Shops({ shops, people, act }) {
  const [showSamples, setShowSamples] = useState(false)
  const list = shops.filter((s) => showSamples || !s.is_sample)
  return (
    <>
      <label className="admin__toggle">
        <input type="checkbox" checked={showSamples} onChange={(e) => setShowSamples(e.target.checked)} />
        Show the sample shops too
      </label>
      {list.length === 0 && <p className="muted">No seller shops yet.</p>}
      <ul className="manage-list">
        {list.map((s) => (
          <ShopRow key={s.id} shop={s} owner={people.get(s.owner_id)} act={act} />
        ))}
      </ul>
    </>
  )
}

function ShopRow({ shop, owner, act }) {
  const [busy, setBusy] = useState(false)
  const change = async (status) => {
    if (status === 'suspended' && !window.confirm(`Suspend ${shop.name}? It leaves the market until you reopen it.`)) return
    setBusy(true)
    await act(() => setShopStatus(shop.id, status), `${shop.name} is now ${SHOP_STATUS[status].toLowerCase()}.`)
    setBusy(false)
  }
  return (
    <li className="my-shop admin__shop" style={{ '--shop': shop.color }}>
      <div>
        <strong>{shop.name}</strong>
        {shop.is_sample && <span className="sample-badge">Sample</span>}
        <small>
          {shop.category} · Stall {shop.stall_id ?? 'none'} · {shop.productCount} product{shop.productCount === 1 ? '' : 's'}
        </small>
        <small>
          {shop.is_sample ? 'Run by Ahiwa' : personLabel(owner, shop.owner_name)}
          {shop.whatsapp ? ` · WhatsApp ${formatPhone(shop.whatsapp)}` : ''}
        </small>
        <small>
          Status: <strong className={`admin__status admin__status--${shop.status}`}>{SHOP_STATUS[shop.status]}</strong>
        </small>
      </div>
      <div className="row">
        <Link to={`/shop/${shop.id}`} className="btn btn--ghost btn--small">Open</Link>
        {shop.status !== 'active' && (
          <button type="button" className="btn btn--small" disabled={busy} onClick={() => change('active')}>Reopen</button>
        )}
        {shop.status === 'active' && (
          <button type="button" className="btn btn--ghost btn--small" disabled={busy} onClick={() => change('hidden')}>Hide</button>
        )}
        {shop.status !== 'suspended' && (
          <button type="button" className="btn btn--ghost btn--danger btn--small" disabled={busy} onClick={() => change('suspended')}>
            Suspend
          </button>
        )}
      </div>
    </li>
  )
}

// ---------- stalls ----------

function Stalls({ data, people, act }) {
  const shopByStall = new Map(data.shops.filter((s) => s.stall_id).map((s) => [s.stall_id, s]))
  const activeBookings = data.bookings.filter((b) => b.status === 'active')
  const bookingByStall = new Map(activeBookings.map((b) => [b.stall_id, b]))
  return (
    <>
      <p className="muted small">
        Open stalls can be booked. Premium stalls stay closed to sellers until paid stalls are switched on, even if
        open here. Prices are per month in naira; 0 means free.
      </p>
      <ul className="manage-list">
        {data.stalls.map((stall) => (
          <StallRow
            key={stall.id}
            stall={stall}
            shop={shopByStall.get(stall.id)}
            booking={bookingByStall.get(stall.id)}
            people={people}
            act={act}
          />
        ))}
      </ul>
      <h2>Bookings</h2>
      {data.bookings.length === 0 ? (
        <p className="muted">No bookings yet.</p>
      ) : (
        <div className="admin__table-wrap">
          <table className="admin__table">
            <thead>
              <tr>
                <th>Stall</th>
                <th>Shop</th>
                <th>Seller</th>
                <th>Status</th>
                <th>Since</th>
              </tr>
            </thead>
            <tbody>
              {data.bookings.map((b) => (
                <tr key={b.id}>
                  <td>{b.stall_id}</td>
                  <td>{data.shops.find((s) => s.id === b.shop_id)?.name ?? '—'}</td>
                  <td>{b.seller_id ? personLabel(people.get(b.seller_id)) : 'Ahiwa sample'}</td>
                  <td>{b.status}</td>
                  <td>{when(b.starts_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function StallRow({ stall, shop, booking, people, act }) {
  const [price, setPrice] = useState(String(stall.monthly_price))
  const [busy, setBusy] = useState(false)
  const priceChanged = Number(price) !== stall.monthly_price
  const run = async (patch, done) => {
    setBusy(true)
    await act(() => updateStall(stall.id, patch), done)
    setBusy(false)
  }
  return (
    <li className="card admin__stall">
      <div className="card__row">
        <div>
          <strong>Stall {stall.id}</strong>
          <span className={`admin__pill ${stall.tier === 'premium' ? 'admin__pill--premium' : ''}`}>{stall.tier}</span>
          {stall.is_entrance && <span className="admin__pill">entrance</span>}
          <p className="muted small">
            {shop
              ? `${shop.name}${shop.is_sample ? ' (sample)' : ''}${booking?.seller_id ? ` · ${personLabel(people.get(booking.seller_id))}` : ''}`
              : stall.is_bookable
                ? 'Empty, open for booking'
                : 'Empty, closed'}
          </p>
        </div>
        <button
          type="button"
          className={`btn btn--small ${stall.is_bookable ? 'btn--ghost' : ''}`}
          disabled={busy}
          onClick={() =>
            run({ isBookable: !stall.is_bookable }, `Stall ${stall.id} is now ${stall.is_bookable ? 'closed' : 'open'}.`)
          }
        >
          {stall.is_bookable ? 'Close' : 'Open'}
        </button>
      </div>
      <form
        className="admin__price"
        onSubmit={(e) => {
          e.preventDefault()
          run({ monthlyPrice: price }, `Stall ${stall.id} now costs ${formatPrice(Math.round(Number(price)))} a month.`)
        }}
      >
        <label>
          Monthly price (₦)
          <input type="number" inputMode="numeric" min="0" step="100" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <button type="submit" className="btn btn--small" disabled={busy || !priceChanged || price === ''}>
          Save price
        </button>
      </form>
    </li>
  )
}

// ---------- streets ----------

function Streets({ data, act }) {
  const sectionName = (id) => data.sections.find((s) => s.id === id)?.name ?? id
  const liveName = (id) => data.streetNames.find((n) => n.street_id === id && n.status === 'active')
  return (
    <>
      <p className="muted small">
        Sellers can pay to name a street after themselves. Set the monthly price here; sellers get 10% off for 6 months
        and 20% off for 12.
      </p>
      <ul className="manage-list">
        {data.streets.map((st) => (
          <StreetRow key={st.id} street={st} section={sectionName(st.section_id)} live={liveName(st.id)} act={act} />
        ))}
      </ul>
    </>
  )
}

function StreetRow({ street, section, live, act }) {
  const [price, setPrice] = useState(String(street.monthly_price))
  const [busy, setBusy] = useState(false)
  const run = async (patch, done) => {
    setBusy(true)
    await act(() => updateStreet(street.id, patch), done)
    setBusy(false)
  }
  return (
    <li className="card admin__stall">
      <div className="card__row">
        <div>
          <strong>{street.default_name}</strong>
          <p className="muted small">
            {section} section
            {live ? ` · now named ${live.display_name} until ${when(live.ends_at)}` : ''}
          </p>
        </div>
        <button
          type="button"
          className={`btn btn--small ${street.is_nameable ? 'btn--ghost' : ''}`}
          disabled={busy}
          onClick={() =>
            run(
              { isNameable: !street.is_nameable },
              street.is_nameable ? `${street.default_name} can’t be named now.` : `${street.default_name} can be named again.`,
            )
          }
        >
          {street.is_nameable ? 'Stop naming' : 'Allow naming'}
        </button>
      </div>
      <form
        className="admin__price"
        onSubmit={(e) => {
          e.preventDefault()
          run({ monthlyPrice: price }, `Naming ${street.default_name} now costs ${formatPrice(Math.round(Number(price)))} a month.`)
        }}
      >
        <label>
          Price to name it, per month (₦)
          <input type="number" inputMode="numeric" min="0" step="500" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <button
          type="submit"
          className="btn btn--small"
          disabled={busy || Number(price) === street.monthly_price || price === ''}
        >
          Save price
        </button>
      </form>
    </li>
  )
}

// ---------- billboards ----------

const SPOT_NAMES = {
  'hall-west': 'Main hall, left side',
  'hall-east': 'Main hall, right side',
  'street-north': 'Second Street, north side',
  'street-south': 'Second Street, south side',
  'street-end': 'Fountain Corner, end of Second Street',
  'lantern-north': 'Lantern Street, north side',
  'palm-garden': 'Baobab Garden, end of Palm Lane',
}

function Billboards({ boards, act }) {
  const known = new Set(BILLBOARD_SPOTS.map((s) => s.id))
  return (
    <>
      <p className="muted small">
        Five boards stand above the stalls. For now they show Ahiwa and OKIKE promotions. Change the words or put up a
        picture; a picture is cropped to the board’s shape, twice as wide as it is tall. Shoppers who tap a board with a
        link go to that page.
      </p>
      <ul className="manage-list">
        {boards
          .filter((b) => known.has(b.id))
          .map((b) => (
            <BillboardRow key={b.id} board={b} act={act} />
          ))}
      </ul>
    </>
  )
}

function BillboardRow({ board, act }) {
  const [form, setForm] = useState({
    headline: board.headline,
    body: board.body,
    cta: board.cta,
    link: board.link ?? '',
    color: board.color,
  })
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const name = SPOT_NAMES[board.id] ?? board.id
  const run = async (fn, done) => {
    setBusy(true)
    await act(fn, done)
    setBusy(false)
  }
  const changed =
    form.headline !== board.headline ||
    form.body !== board.body ||
    form.cta !== board.cta ||
    form.link !== (board.link ?? '') ||
    form.color !== board.color

  return (
    <li className="card admin__stall">
      <div className="card__row">
        <div>
          <strong>{name}</strong>
          <span className={`admin__pill ${board.is_on ? 'admin__pill--premium' : ''}`}>{board.is_on ? 'showing' : 'off'}</span>
        </div>
        <button
          type="button"
          className={`btn btn--small ${board.is_on ? 'btn--ghost' : ''}`}
          disabled={busy}
          onClick={() => run(() => updateBillboard(board.id, { isOn: !board.is_on }), `${name} board is now ${board.is_on ? 'off' : 'showing'}.`)}
        >
          {board.is_on ? 'Switch off' : 'Switch on'}
        </button>
      </div>
      <div className="admin__board-preview" style={{ background: form.color }}>
        {board.imageUrl ? (
          <img src={board.imageUrl} alt="" />
        ) : (
          <>
            <strong>{form.headline || 'Headline'}</strong>
            <span>{form.body}</span>
            {form.cta && <em>{form.cta}</em>}
          </>
        )}
      </div>
      <form
        className="admin__board-form"
        onSubmit={(e) => {
          e.preventDefault()
          run(() => updateBillboard(board.id, form), `${name} board saved.`)
        }}
      >
        <label className="admin__note">
          Headline
          <input value={form.headline} maxLength={40} onChange={set('headline')} />
        </label>
        <label className="admin__note">
          Text
          <input value={form.body} maxLength={90} onChange={set('body')} />
        </label>
        <label className="admin__note">
          Bottom line <span className="muted">(for example a web address)</span>
          <input value={form.cta} maxLength={40} onChange={set('cta')} />
        </label>
        <label className="admin__note">
          Link when tapped <span className="muted">(optional, starts with https://)</span>
          <input type="url" inputMode="url" value={form.link} maxLength={300} onChange={set('link')} />
        </label>
        <div className="swatches" role="radiogroup" aria-label="Board colour">
          {[...new Set([board.color, ...SHOP_COLORS, '#1b1410', '#9a3412'])].map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={form.color === c}
              aria-label={c}
              className={`swatch ${form.color === c ? 'swatch--picked' : ''}`}
              style={{ background: c }}
              onClick={() => setForm({ ...form, color: c })}
            />
          ))}
        </div>
        <div className="row">
          <button type="submit" className="btn btn--small" disabled={busy || !changed}>Save words</button>
          <label className="btn btn--ghost btn--small file-btn">
            {board.imageUrl ? 'Change picture' : 'Use a picture'}
            <input
              type="file"
              accept="image/*"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) run(() => setBillboardPicture(board.id, file), `${name} board now shows your picture.`)
              }}
            />
          </label>
          {board.imageUrl && (
            <button
              type="button"
              className="btn btn--ghost btn--small"
              disabled={busy}
              onClick={() => run(() => updateBillboard(board.id, { imagePath: '' }), `${name} board shows its words again.`)}
            >
              Remove picture
            </button>
          )}
        </div>
      </form>
    </li>
  )
}

// ---------- people ----------

const ROLE = { admin: 'Admin', seller: 'Seller', shopper: 'Shopper' }

function People({ people, shops }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const list = people.filter(
    (p) => !q || [p.email, p.display_name, p.phone].some((v) => String(v ?? '').toLowerCase().includes(q)),
  )
  return (
    <>
      <input
        className="search-input"
        type="search"
        placeholder="Search by name, email or number"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p className="muted small">
        {list.length} of {people.length} account{people.length === 1 ? '' : 's'}
      </p>
      <ul className="manage-list">
        {list.map((p) => {
          const own = shops.filter((s) => s.owner_id === p.id)
          return (
            <li key={p.id} className="card admin__person">
              <div className="card__row">
                <strong>{p.display_name || 'No name yet'}</strong>
                <span className={`admin__pill ${p.role === 'admin' ? 'admin__pill--premium' : ''}`}>{ROLE[p.role] ?? p.role}</span>
              </div>
              <p className="muted small">
                {p.email}
                {p.phone ? ` · WhatsApp ${formatPhone(p.phone)}` : ''}
              </p>
              <p className="muted small">
                Joined {when(p.created_at)}
                {p.last_sign_in_at ? ` · last signed in ${when(p.last_sign_in_at)}` : ''}
                {own.length ? ` · ${own.map((s) => s.name).join(', ')}` : ''}
              </p>
            </li>
          )
        })}
      </ul>
    </>
  )
}

// ---------- waitlist ----------

function Waitlist({ rows }) {
  const download = () => {
    const blob = new Blob([waitlistCsv(rows)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ahiwa-waitlist-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  if (rows.length === 0) {
    return <p className="muted">Nobody is on the waitlist yet.</p>
  }
  return (
    <>
      <button type="button" className="btn btn--ghost btn--small" onClick={download}>
        Download as a spreadsheet (CSV)
      </button>
      <div className="admin__table-wrap">
        <table className="admin__table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Interest</th>
              <th>City</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.email}</td>
                <td>{r.name || '—'}</td>
                <td>{r.interest}</td>
                <td>{r.city || '—'}</td>
                <td>{when(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

// ---------- small helpers ----------

function when(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function months(n) {
  return n === 1 ? '1 month' : `${n} months`
}

function personLabel(person, fallback = '') {
  if (!person) return fallback || 'unknown account'
  const name = person.display_name || fallback
  return name ? `${name} (${person.email})` : person.email ?? 'unknown account'
}
