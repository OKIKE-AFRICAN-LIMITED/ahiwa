import { Link, useParams } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import { formatPrice, getShop } from '../lib/store.js'

export default function ShopPage() {
  const { shopId } = useParams()
  const shop = getShop(shopId)

  if (!shop) {
    return (
      <main className="page">
        <Brand />
        <h1>Shop not found</h1>
        <Link to="/" className="btn">Back to the market</Link>
      </main>
    )
  }

  return (
    <main className="page">
      <Brand />
      <section className="shop-hero" style={{ '--shop': shop.color }}>
        <span className="tag">{shop.category} · Stall {shop.slotId}</span>
        <h1>{shop.name}</h1>
        <p>{shop.tagline}</p>
        <small>Run by {shop.owner}</small>
      </section>

      <h2>What's on sale</h2>
      {shop.products.length === 0 ? (
        <p className="muted">This seller hasn't added products yet.</p>
      ) : (
        <ul className="products">
          {shop.products.map((p) => (
            <li key={p.id} className="product">
              <div className="product__img" style={{ background: shop.color }} />
              <span>{p.name}</span>
              <strong>{formatPrice(p.price, shop.currency)}</strong>
            </li>
          ))}
        </ul>
      )}

      <div className="row">
        <Link to={`/?stall=${shop.slotId}`} className="btn">Back to the stall</Link>
        <Link to="/" className="btn btn--ghost">Market entrance</Link>
      </div>
    </main>
  )
}
