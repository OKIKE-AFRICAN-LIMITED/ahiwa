# Ahiwa · Market of the World

**Ahiwa** (from Igbo *ahịa* "market" + *ụwa* "world") is a 3D online marketplace by OKIKE.
Sellers book a stall in a virtual market hall. Shoppers walk through the hall in 3D,
see the shops on either side, and walk up to a stall to step into that shop and see what it sells.
It's for anyone, anywhere, and it runs in the browser on a phone or a computer.

This repository is the **starter structure**: a working skeleton to build on, not the finished product.

## What works today

- **Walkable 3D market hall** with an entrance arch, a main walkway and 8 stall spots (5 filled with sample shops).
- **Walking controls**: W A S D or arrow keys on a computer, an on-screen joystick on a phone, drag to look around.
- **Walk up to a stall** and a card offers *Enter shop*. Tapping a stall does the same.
- **Shop pages** (`/shop/:shopId`) listing the seller's products and prices.
- **Stall booking** (`/book`): a seller picks a free spot, names the shop, picks a category and awning colour, and their stall appears in the hall.
- **Free and premium spots**: basic stalls are free at launch. The spots by the entrance and along the main walkway are marked premium and are not bookable yet (they become paid spots later).

Bookings are saved only in the browser for now (localStorage), so the starter runs with no server, no accounts and no cost.

## Stack (all free)

| Part | Tool |
| --- | --- |
| Build tool | [Vite](https://vite.dev) |
| UI | [React](https://react.dev) |
| 3D | [three.js](https://threejs.org) with [React Three Fiber](https://r3f.docs.pmnd.rs) and [drei](https://drei.docs.pmnd.rs) |
| Pages | [React Router](https://reactrouter.com) |
| Data (for now) | Browser localStorage, behind one small module (`src/lib/store.js`) |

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
    market.js               the hall size, stall spots (basic/premium), categories, sample shops
  lib/
    store.js                the only place that reads/writes shops and bookings
  components/
    Brand.jsx               Ahiwa wordmark link
    TouchJoystick.jsx       on-screen joystick for phones
    market/
      MarketScene.jsx       the 3D canvas: lights, sky, hall, stalls, player
      Hall.jsx              floor, walls, walkway, entrance arch
      Stall.jsx             one stall: counter, awning, goods, floating sign
      Player.jsx            first-person walking and looking, kept inside the hall
  pages/
    MarketPage.jsx          the 3D market plus the overlay (top bar, nearby-shop card, joystick)
    ShopPage.jsx            one seller's shop
    BookStallPage.jsx       seller stall booking
    NotFoundPage.jsx
```

### How the pieces fit

- `data/market.js` defines **slots**: fixed stall spots with a position, a side of the walkway and a tier (`basic` or `premium`).
- `lib/store.js` joins slots with shops (`getSlots()`), finds a shop (`getShop()`) and books a stall (`bookStall()`).
  Swap this one file for real API calls when a backend arrives; the 3D scene and pages don't need to change.
- `MarketPage` passes the slots to the 3D scene. The `Player` reports where the shopper is, and the page shows the nearest stall's card.
- `/?stall=A2-L` starts the shopper standing in front of that stall (used after booking and when leaving a shop).

## Next steps

1. **Shared backend** so bookings and shops are real for everyone: accounts for sellers, a shops table, a stalls table and product photos (a free Supabase project fits well).
2. **Seller dashboard** to add and edit products with photos.
3. **Hosting** on a free plan (for example Vercel) so the market has a link people can open.
4. **Better 3D**: low-poly stall models, product images on the counters, a minimap, and lighter assets for slow connections.
5. **Paid premium spots** by the entrance and main walkway, and later a small cut per sale.
6. **More halls** once the first hall is busy.

Ideas to consider: a quick search beside walking, for shoppers who know what they want.

---

An OKIKE project.
