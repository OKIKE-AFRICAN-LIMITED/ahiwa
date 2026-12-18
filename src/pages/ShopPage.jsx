import { useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import WhatsAppButton from '../components/WhatsAppButton.jsx'
import { canManage, formatPrice, getShop, orderMessage } from '../lib/store.js'
import { useMarket } from '../lib/useMarket.js'

export default function ShopPage() {
  useMarket()
  const { shopId } = useParams()
  const { hash } = useLocation()
  const shop = getShop(shopId)
  const mine = canManage(shop)

  // /shop/x#productId scrolls to that product (used by search).
  useEffect(() => {
    if (!hash) return
    const el = document.getElementById(decodeURIComponent(hash.slice(1)))
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('product--flash')
    const t = setTimeout(() => el.classList.remove('product--flash'), 1800)
    return () => clearTimeout(t)
  }, [hash, shopId])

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
        {shop.tagline && <p>{shop.tagline}</p>}
        <small>Run by {shop.owner}</small>
        <div className="row shop-hero__actions">
          <WhatsAppButton phone={shop.whatsapp} message={orderMessage(shop)}>
            Chat with {shop.owner}
          </WhatsAppButton>
          {mine && (
            <Link to={`/sell/shop/${shop.id}`} className="btn btn--light">Manage my shop</Link>
          )}
        </div>
      </section>

      <h2>What's on sale</h2>
      {shop.products.length === 0 ? (
        <p className="muted">
          {mine ? 'Your shop is empty. ' : 'This seller hasn’t added products yet.'}
          {mine && <Link to={`/sell/shop/${shop.id}`}>Add your first product</Link>}
        </p>
      ) : (
        <ul className="products">
          {shop.products.map((p) => (
            <li key={p.id} id={p.id} className="product">
              {p.image ? (
                <img className="product__img" src={p.image} alt={p.name} loading="lazy" />
              ) : (
                <div className="product__img product__img--blank" style={{ background: shop.color }}>
                  {p.name.slice(0, 1)}
                </div>
              )}
              <span className="product__name">{p.name}</span>
              <strong>{formatPrice(p.price, shop.currency)}</strong>
              {p.description && <p className="product__desc">{p.description}</p>}
              {shop.whatsapp && (
                <WhatsAppButton small phone={shop.whatsapp} message={orderMessage(shop, p)}>
                  Order on WhatsApp
                </WhatsAppButton>
              )}
            </li>
          ))}
        </ul>
      )}
      {!shop.whatsapp && shop.products.length > 0 && (
        <p className="muted small">
          This is a sample shop, so it has no WhatsApp number. Real sellers get an order button on every product.
        </p>
      )}

      <div className="row">
        <Link to={`/?stall=${shop.slotId}`} className="btn">Back to the stall</Link>
        <Link to="/" className="btn btn--ghost">Market entrance</Link>
      </div>
    </main>
  )
}
