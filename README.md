# Ahiwa · Market of the World

**Ahiwa** (from Igbo *ahịa* "market" + *ụwa* "world") is a 3D online marketplace by OKIKE.
Sellers book a stall in a virtual market hall. Shoppers walk through the hall in 3D,
see the shops on either side, and walk up to a stall to step into that shop and see what it sells.
It's for anyone, anywhere, and it runs in the browser on a phone or a computer.

This repository is the **starter structure**: a working skeleton to build on, not the finished product.

## What works today

- **An open-air Nigerian market in 3D**: red earth, a paved walkway, striped stall awnings, painted signboards,
  bunting and bulbs overhead, a green-and-white gate, shade trees and shoppers walking about.
  Each stall shows goods that match its category (fabric bolts, soup bowls, carvings, phones and so on).
- **Entrance gate and central square**: painted pillars, an arch with the AHIWA sign facing both ways, flags and
  lamps. The walkway leads to a laid-stone square with a big shade tree on a round seat, traders under striped
  umbrellas, benches and bunting.
- **Streets to wander**: the market is a loop you can walk round, with a lane off the other side.
  - **Second Street** leads off the square through a blue arch: eight free stalls (B1 to B4, both sides) and bunting,
    out to **Fountain Corner**.
  - **Lantern Street** turns north at the fountain, under strings of paper lanterns, round **Lantern Corner** (a shade
    tree hung with lanterns) and back west to the hall through a red arch by the gate: twelve free stalls (D1 to D6).
  - **Palm Lane** leaves the hall's west side through a green arch, past palms, and turns down to **Baobab Garden**:
    ten free stalls (C1 to C5).
  The top bar says where you are.
- **Billboards**: seven boards on steel posts above the stalls, showing Ahiwa and OKIKE promotions for now. Admins
  change the words, colour, link or picture, or switch a board off, in the admin app (ahiwa-admin.vercel.app). Tapping a board with a link
  opens it.
- **Real surfaces**: weathered planks, rough wood posts, worn counter tops, rusty zinc roofs, red laterite earth,
  paving, plaster and cobbles are public-domain (CC0) photo textures from Poly Haven, in `public/textures` (about
  half a megabyte, credits in `CREDITS.md` there). Computers also get their bump ("normal") maps; phones skip them.
- **Your own time of day**: the market follows each visitor's own clock: morning, day, a golden late afternoon, dusk
  and night, with stars, a moon, glowing lamps and lanterns, lit stall signs and pools of lamplight on the ground (no
  real lights, so phones stay smooth). Computers draw live shadows as the sun moves; phones draw the shadows once with the
  sun held still and reuse them, so they get real shadows for almost nothing.
- **Billboard bookings** (`/advertise`): a signed-in business picks a board and dates, uploads a design (cropped to the
  board's 2:1 shape) and adds a link and a WhatsApp number. Designs go to a private storage bucket; an admin approves
  or turns each one down in the admin app, and only approved designs show, on their dates. Price is agreed on WhatsApp
  for now.
- **A town round the market**: painted houses with zinc roofs and water tanks beyond the fences, street lamps with
  glowing lanterns along both walkways, and soft shade under every stall. Light comes from a warm sky as well as the
  sun. Computers also get soft contact shadows, a glow round the lamps and darker corners (`Effects.jsx`), which phones
  skip; on phones a street's stalls are drawn only when you are near it.
- **People**: shoppers, sellers and hawkers built from simple shapes, with geles, caps, wrappers and kaftans. Walkers
  swing their arms and legs along the walkway and round the square, some carrying trays on their heads; sellers stand
  behind counters and wave now and then. Each body part is one instanced mesh, so the crowd costs about ten draw calls.
- **Goods in front of stalls**: basins of tomatoes and pepper, sacks of grain, stacked yams, a rail of Ankara gowns,
  carved stools and a drum, speakers and a phone showcase, depending on the shop's category.
- **Real wooden stalls**: plank walls and counters with grain and knots, four posts and beams, a striped cloth
  awning that sags between the posts, a painted signboard with the shop's name, and a bare bulb.
  The shop's own products hang on the back wall in small frames: the seller's photo (or the product's name)
  with its price underneath.
- **Market sounds** made in the browser (crowd murmur, distant voices, a talking drum, a highlife guitar from the square, a hawker's bell and a far-off motorbike horn), off until you tap the
  speaker button, with a mute.
- **Walking controls**: W A S D or arrow keys on a computer, an on-screen joystick on a phone, drag to look around.
  Stalls are solid, so you walk around them, not through them.
- **Quick search** beside the walk: find a shop or product by name, word or category, then *Walk there* to jump to
  its stall or open the shop. With no words it lists every shop, so it also works when 3D can't start.
- **Shop pages** (`/shop/:shopId`) with product photos, descriptions and prices, and an **Order on WhatsApp**
  button on every product that opens a chat with the seller and a message already written.
- **Sellers** (`/sell`): sign up with a name and WhatsApp number, book a free stall, then add, edit and remove
  products with photos (`/sell/shop/:shopId`). Photos are shrunk on the phone before saving.
- **Free and premium spots**: basic stalls are free at launch. The spots by the entrance and along the main walkway
  are marked premium and are not bookable yet (they become paid spots later).
- **Lighter on phones**: phones get no shadows, a smaller crowd and a lower resolution, which drops further if the
  frame rate falls. The 3D code loads only on the market page, so shop and seller pages open quickly.
- **A plain list of every shop** (`/shops`) with search and category filters, for phones that can't show 3D or
  anyone who just wants to find something fast. Each shop links to its page and to its stall in 3D.
- **A short welcome** the first time someone opens the market: what Ahiwa is, how buying and selling work, and
  that sample shops are examples. Shown once per browser.
- **Information pages**: About, How it works, FAQ, Contact, Terms, Privacy and Seller terms and pricing, linked from a
  footer on every page. Terms, Privacy and Seller terms are drafts, not legal advice.
- **Sample shops are labelled** everywhere (list, search, near-card, shop page). Their order buttons are shown but
  switched off, since they have no real seller.
- **Page titles and a share picture** (`public/og-image.png`), so links look right when shared on WhatsApp and social apps.
- **Smoother loading**: a loading screen stays over the market until the first picture is drawn, then fades. Other
  pages fetch the 3D code quietly in the background, so returning to the market is quicker.

### Details still to fill in

Edit `src/data/site.js`. Anything left empty shows as "to be announced" on the site:

- `SITE`: who runs Ahiwa, contact email, contact WhatsApp number, location.
- `PRICING`: how many sellers get a free stall, how long it stays free, premium spot price, street naming price,
  new section fee, commission, and how many days' notice sellers get before prices change. Pay-ahead discounts
  (6 and 12 months) are set to 10% and 20% as placeholders.

Stalls, shops and products come from the shared Supabase database (`src/lib/backend.js`, tables in
`supabase/migrations/20261218153000_init.sql`). Sellers sign up and sign in with an email and password (confirming the email once), so their shop shows
for everyone and works on any phone; product photos go to the `product-images` storage bucket. If the database can't
be reached, the site falls back to the sample shops and saves new sellers on that device only.

The database address and publishable key are public by design (the database's row level security decides who can
change what). `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` override them; `VITE_SUPABASE_URL=off` runs
without the database. Never put the secret (service role) key in a `VITE_` setting.

### Supabase settings for sign-in

In the Supabase dashboard for the Ahiwa project:

1. **Authentication → URL Configuration → Site URL:** `https://ahiwa-murex.vercel.app`
2. **Redirect URLs:** add `https://ahiwa-murex.vercel.app/**` and `https://*-okike-s-projects.vercel.app/**`
   (Vercel previews). Add a custom domain here too when there is one.
3. **Authentication → Sign In / Providers → Email:** keep the email provider and "Confirm email" on. Passwords need at
   least 6 characters there; the app asks for 8. Email links are used only to confirm a new account and for "Forgot
   password" (which also lets sellers from before passwords set one).
4. **Custom SMTP (recommended before launch):** Supabase's built-in email only sends a few emails an hour. Under
   Authentication → Emails → SMTP Settings, add a mail account (for example a Zoho Mail address) so every seller gets
   their email.

## Stack (all free)

| Part | Tool |
| --- | --- |
| Build tool | [Vite](https://vite.dev) |
| UI | [React](https://react.dev) |
| 3D | [three.js](https://threejs.org) with [React Three Fiber](https://r3f.docs.pmnd.rs) and [drei](https://drei.docs.pmnd.rs) |
| Pages | [React Router](https://reactrouter.com) |
| Data (for now) | Browser localStorage, behind one small module (`src/lib/store.js`) |

No outside 3D models, images or sounds are used, so there is nothing to credit or license: every shape is built
in code and every texture (wood, cloth, signs, ground) is drawn on a canvas in the browser.

## Run it

Needs Node.js 20 or newer.

```bash
npm install
npm run dev      # open the address it prints; add --host to try it on your phone over Wi-Fi
npm run build    # production build into dist/
npm run lint
```

## Project structure

```
index.html                  page shell, mobile viewport, title
vercel.json                 lets page links like /shop/... work when hosted (single-page app)
src/
  main.jsx                  entry point
  App.jsx                   routes: /  /shop/:shopId  /book
  index.css                 all styles (mobile first)
  data/
    market.js               the hall and streets, stall spots, fences, lamps, billboard spots, sample shops
  lib/
    store.js                the only place that reads/writes sellers, shops and products; search; WhatsApp links
    useMarket.js            re-renders a page when market data changes
    ambience.js             market sounds made with the Web Audio API
    quality.js              picks 3D detail for the device
    image.js                shrinks product photos before saving
  components/
    Brand.jsx               Ahiwa wordmark link
    TouchJoystick.jsx       on-screen joystick for phones
    SearchSheet.jsx         quick search panel over the market
    SoundButton.jsx         market sounds on/off
    WhatsAppButton.jsx      opens a WhatsApp chat with a message written
    SellerSignUp.jsx        seller sign-up form
    ProductForm.jsx         add or edit a product with a photo
    market/
      MarketScene.jsx       the 3D canvas: day cycle, lights, sky, shadows, hall, streets, stalls, crowd, player
      Hall.jsx              walkway, mural, gate, square, bunting in the hall
      Streets.jsx           earth, fences, paving, arches, flags, lanterns, fountain, lantern tree, baobab, palms, trees
      materials.jsx         loads the photo textures; surfaces.js shares them (useSurface)
      glow.js               lamps and lanterns that brighten towards dusk
      Surroundings.jsx      the town beyond the fences, street lamps, soft shade under stalls
      Billboards.jsx        billboards on posts; text drawn on a canvas, or an admin's picture
      Effects.jsx           finishing effects for computers only (ambient occlusion, glow, vignette)
      People.jsx            shoppers, sellers and hawkers (instanced, so it stays light)
      Stall.jsx             one stall: wooden frame, plank walls, cloth awning, signboard, framed products
      Goods.jsx             goods on the counter, by category
      textures.js           wood, cloth, signs, product cards, earth and paving drawn on a canvas
      Player.jsx            first-person walking and looking, kept inside the hall and streets
  pages/
    MarketPage.jsx          the 3D market plus the overlay (top bar, nearby-shop card, joystick)
    ShopPage.jsx            one seller's shop
    BookStallPage.jsx       seller stall booking
    SellPage.jsx            seller sign-up and their shops
    ManageShopPage.jsx      edit shop details and products
    NotFoundPage.jsx
supabase/
  README.md                 how to set up the Supabase project and which keys go where
  migrations/               the full database setup, ready to paste into the SQL editor
```

### How the pieces fit

- `data/market.js` defines **slots**: fixed stall spots with a position, a side of the walkway and a tier (`basic` or `premium`).
- `lib/store.js` joins slots with shops (`getSlots()`), finds a shop (`getShop()`) and books a stall (`bookStall()`).
  Swap this one file for real API calls when a backend arrives; the 3D scene and pages don't need to change.
- `MarketPage` passes the slots to the 3D scene. The `Player` reports where the shopper is, and the page shows the nearest stall's card.
- `/?stall=A2-L` starts the shopper standing in front of that stall (used after booking and when leaving a shop).

## Next steps

1. **Shared backend** so sellers, shops and products are real for everyone, on any phone: a free Supabase project
   with the tables in `supabase/migrations/20261218153000_init.sql`, phone or email sign-in, and photo storage.
2. **Real shops**: replace the sample shops with real sellers, real photos and WhatsApp numbers.
3. **A custom domain** instead of the vercel.app address.
4. **Better 3D**: product photos on the counters, a minimap, and more market details.
5. **Paid premium spots** by the entrance and main walkway, and later a small cut per sale.
6. **More halls** once the first hall is busy.

---

An OKIKE project.
