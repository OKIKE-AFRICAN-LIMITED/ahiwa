import { Link } from 'react-router-dom'
import InfoLayout, { Tba } from './InfoLayout.jsx'
import { PRICING, SITE } from '../../data/site.js'
import { whatsappLink } from '../../lib/store.js'

export function AboutPage() {
  return (
    <InfoLayout title="About Ahiwa">
      <p>
        Ahiwa is an online market you can walk through. {SITE.meaning} Sellers set up a stall, buyers stroll the
        market or browse a simple list, and orders go straight to the seller on WhatsApp.
      </p>
      <p>
        It is built for small traders who sell from a shop, a stall or their phone, and for buyers anywhere who want
        to find them. The 3D market makes browsing feel like a real market day. The list view is there for when you
        just want to find something fast.
      </p>
      <h2>Where Ahiwa is now</h2>
      <ul>
        <li>The market is open to browse. The shops you see now are samples that show how a stall works.</li>
        <li>Basic stalls are free while Ahiwa launches. See the <Link to="/sell/terms">seller terms</Link>.</li>
        <li>Sellers sign in with their email and password, so their shop works on any phone.</li>
        <li>Ahiwa does not take payments or deliver goods yet. Buyers and sellers agree on those over WhatsApp.</li>
      </ul>
      <h2>Who runs Ahiwa</h2>
      <p>
        <Tba value={SITE.operator}>Ahiwa is run by {SITE.operator}.</Tba>
      </p>
    </InfoLayout>
  )
}

export function HowItWorksPage() {
  return (
    <InfoLayout title="How Ahiwa works">
      <h2>For buyers</h2>
      <ol>
        <li>
          <strong>Find a shop.</strong> Walk the 3D market, search by word, or open the{' '}
          <Link to="/shops">list of all shops</Link>.
        </li>
        <li>
          <strong>Pick what you want.</strong> Each shop shows its products with prices.
        </li>
        <li>
          <strong>Order on WhatsApp.</strong> Tap Order on WhatsApp and a chat opens with the seller, with your order
          already written. Agree on payment and delivery with the seller there.
        </li>
      </ol>
      <h2>For sellers</h2>
      <ol>
        <li>
          <strong>Sign up.</strong> Add your name, the WhatsApp number buyers should reach, your email and a password.
          Tap the link Ahiwa emails you once to confirm your email, then sign in with your password.
        </li>
        <li>
          <strong>Book a stall.</strong> Basic stalls are free during launch. Pick a spot, name your shop and choose
          its colour.
        </li>
        <li>
          <strong>Add your products.</strong> A photo, a name and a price. They appear on your stall in the 3D market
          and on your shop page, each with an order button.
        </li>
      </ol>
      <p>
        <Link to="/sell" className="btn">Open a stall</Link>
      </p>
      <h2>Staying safe</h2>
      <p>
        Ahiwa doesn't handle money yet, so check a seller before you pay. Ask questions on WhatsApp, and where you
        can, pay on delivery or collect in person.
      </p>
    </InfoLayout>
  )
}

const FAQS = [
  ['What is Ahiwa?', 'An online market you can walk through in 3D, or browse as a list. Each stall is a seller, and you order from them on WhatsApp.'],
  ['How do I pay?', 'You agree payment directly with the seller on WhatsApp. Ahiwa does not take or hold payments yet, so check the seller first and pay on delivery where you can.'],
  ['How does delivery work?', 'Each seller arranges their own delivery or pickup. Ask them on WhatsApp before you pay.'],
  ['What are sample shops?', 'Shops marked “Sample shop” are examples that show how Ahiwa works. They are not real sellers and you cannot order from them.'],
  ['Does it cost anything to sell?', 'Basic stalls are free during launch. Premium spots by the entrance will be paid. The seller terms page has the details.'],
  ['My phone can’t show the 3D market. Can I still shop?', 'Yes. Open “All shops” for a plain list of every shop and product. It works on any phone.'],
  ['I’m a seller. What if I change phones or clear my browser?', 'Your shop is kept safe online. On a new phone, open Sell here, choose “I already have a seller account” and sign in with the same email and password. Forgot it? Tap “Forgot password” and we’ll email you a link to set a new one.'],
  ['Who can see my shop?', 'Shop names, products, prices and your WhatsApp number are shown publicly so buyers can reach you.'],
]

export function FaqPage() {
  return (
    <InfoLayout title="Questions and answers">
      <div className="faq">
        {FAQS.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </InfoLayout>
  )
}

export function ContactPage() {
  const wa = SITE.contactWhatsApp ? whatsappLink(SITE.contactWhatsApp, 'Hello Ahiwa, ') : null
  const nothing = !SITE.contactEmail && !wa && !SITE.location
  return (
    <InfoLayout title="Contact Ahiwa">
      {nothing ? (
        <p>
          Contact details are <em className="tba">to be announced</em>. To reach a seller, use the WhatsApp button on
          their shop page.
        </p>
      ) : (
        <ul className="contact-list">
          {SITE.contactEmail && (
            <li>
              Email: <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
            </li>
          )}
          {wa && (
            <li>
              WhatsApp: <a href={wa} target="_blank" rel="noopener noreferrer">chat with Ahiwa</a>
            </li>
          )}
          {SITE.location && <li>Location: {SITE.location}</li>}
        </ul>
      )}
      <p className="muted">Questions about an order go to the seller, since each seller handles their own orders.</p>
    </InfoLayout>
  )
}

export function SellerTermsPage() {
  const d = PRICING.discounts
  return (
    <InfoLayout title="Seller terms and pricing" draft>
      <h2>What's free</h2>
      <p>
        Basic stalls are free while Ahiwa launches: a stall in the market, a shop page, and an Order on WhatsApp
        button on every product.
      </p>
      <ul>
        <li>
          Who gets a free stall:{' '}
          <Tba value={PRICING.freeSellerCount}>the first {PRICING.freeSellerCount} sellers</Tba>
        </li>
        <li>
          How long it stays free: <Tba value={PRICING.freePeriod} />
        </li>
      </ul>
      <h2>Premium spots</h2>
      <p>
        The spots by the market entrance and along the main walkway are premium. More shoppers pass them, so they
        will be paid. They aren't open for booking yet.
      </p>
      <ul>
        <li>
          Premium price: <Tba value={PRICING.premiumMonthly} />
        </li>
        <li>
          Name a street after your shop: <Tba value={PRICING.streetNameMonthly} />
        </li>
        <li>
          Open a new section of the market: <Tba value={PRICING.newSectionFee} /> (new sections are checked before
          they open)
        </li>
        <li>
          Pay ahead: {d[6]}% off for 6 months, {d[12]}% off for 12 months.
        </li>
      </ul>
      <h2>Commission</h2>
      <p>
        A cut of each sale: <Tba value={PRICING.commission} />. Ahiwa does not take payments yet, so for now there is
        nothing to take a cut from.
      </p>
      <h2>Changes</h2>
      <p>
        If prices change, sellers will be told{' '}
        <Tba value={PRICING.noticeDays}>at least {PRICING.noticeDays} days</Tba> before.
      </p>
      <h2>What sellers agree to</h2>
      <ul>
        <li>Sell only what you are allowed to sell, and describe it truthfully, with real prices and photos.</li>
        <li>Answer buyers on WhatsApp and do what you agree with them about payment and delivery.</li>
        <li>No illegal, stolen, fake or dangerous goods.</li>
        <li>Ahiwa may remove a shop that breaks these rules.</li>
      </ul>
      <p>
        See also the general <Link to="/terms">terms of use</Link>.
      </p>
    </InfoLayout>
  )
}

export function TermsPage() {
  return (
    <InfoLayout title="Terms of use" draft>
      <p>By using Ahiwa you agree to these terms.</p>
      <h2>What Ahiwa is</h2>
      <p>
        Ahiwa is a place where sellers show their goods and buyers find them. Sales happen between the buyer and the
        seller, usually on WhatsApp. Ahiwa is not the seller, does not take payment and does not deliver goods.
      </p>
      <h2>Buyers</h2>
      <ul>
        <li>Check the seller, the item and the price before you pay.</li>
        <li>Payment, delivery, returns and refunds are agreed between you and the seller.</li>
        <li>Shops marked “Sample shop” are examples and do not sell anything.</li>
      </ul>
      <h2>Sellers</h2>
      <ul>
        <li>You are responsible for your shop, your goods, your prices and how you deal with buyers.</li>
        <li>The <Link to="/sell/terms">seller terms</Link> also apply to you.</li>
      </ul>
      <h2>Everyone</h2>
      <ul>
        <li>Don't use Ahiwa to cheat, harass or mislead anyone, or to sell anything illegal.</li>
        <li>Ahiwa may change, pause or remove any part of the market, including shops that break these terms.</li>
        <li>Ahiwa is offered as it is, while it is still being built.</li>
      </ul>
      <h2>Who runs Ahiwa</h2>
      <p>
        <Tba value={SITE.operator}>{SITE.operator}</Tba>. Questions: see <Link to="/contact">Contact</Link>.
      </p>
    </InfoLayout>
  )
}

export function PrivacyPage() {
  return (
    <InfoLayout title="Privacy" draft>
      <h2>What Ahiwa keeps today</h2>
      <ul>
        <li>
          <strong>Sellers:</strong> your email (to sign in), name, WhatsApp number, shop details and product photos.
          These are kept in Ahiwa's online database, run on Supabase, so your shop works on any phone. Your email is
          not shown to buyers.
        </li>
        <li>
          <strong>Buyers:</strong> nothing. You don't need an account to browse or order.
        </li>
      </ul>
      <h2>What is public</h2>
      <p>
        A seller's shop name, products, prices, photos and WhatsApp number are shown to everyone, so buyers can reach
        them.
      </p>
      <h2>WhatsApp</h2>
      <p>
        When you tap an order button, WhatsApp opens with a message you can edit before you send it. What happens in
        that chat is covered by WhatsApp's own privacy terms.
      </p>
      <h2>Tracking</h2>
      <p>Ahiwa doesn't use advertising trackers or analytics.</p>
      <h2>Your choices</h2>
      <p>
        Sellers can edit or remove their products at any time. To close a seller account, see{' '}
        <Link to="/contact">Contact</Link>.
      </p>
    </InfoLayout>
  )
}
