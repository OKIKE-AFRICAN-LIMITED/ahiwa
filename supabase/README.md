# Ahiwa database (Supabase)

Everything Ahiwa needs is in one file: `migrations/20261218153000_init.sql`.
It is safe to run on a new, empty project, and safe to run again.

## Set it up

1. Make a free project at supabase.com. Pick the region closest to your shoppers
   (for Nigeria, Europe West (London) is usually the fastest).
2. Open **SQL Editor**, then **New query**.
3. Paste the whole of `migrations/20261218153000_init.sql` and press **Run**.
4. Open **Table Editor**. You should see 15 tables, 5 sections, 8 stalls and 5 sample shops.
   Open **Storage** and you should see the `product-images` bucket.
5. Under **Authentication > Sign In / Providers**, keep **Email** on so sellers can sign in.

## Make yourself an admin

Admins approve new sections and street names. Sign up in the app first, then run:

```sql
update public.profiles set role = 'admin'
 where id = (select id from auth.users where email = 'your-email@example.com');
```

Then open **/admin** on the site (or tap **Admin page** on your seller page). It shows requests
to approve, every shop (hide, suspend or reopen), stalls (open, close, set prices), street
prices, accounts and the waitlist. It needs `20261219150000_admin.sql`, which lets admins read
all shops, bookings and the waitlist, and adds `admin_people()` for account emails.

## Which keys go where

In Supabase, open **Project Settings > API Keys** (and **Data API** for the URL).

| Supabase value | Vercel environment variable | Safe in the browser? |
| --- | --- | --- |
| Project URL | `VITE_SUPABASE_URL` | Yes |
| Publishable key (`sb_publishable_...`), or the older `anon` key | `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes |
| Secret key (`sb_secret_...`) or `service_role` key | Not in Vercel's `VITE_` settings | **No.** Keep it for the server only |

Add both `VITE_` values in Vercel under **Project > Settings > Environment Variables**
for Production and Preview, then redeploy. The app does not read them yet: the next
step is switching `src/lib/store.js` from phone storage to Supabase.

## What is in the database

- **profiles**: one per person; role is shopper, seller or admin. Nobody can make themselves admin from the app.
- **halls, sections, streets, stalls**: the market layout. Sections are trades like Fashion.
  Premium stalls sit at section entrances and stay closed until paid spots open.
- **sections requested by sellers**: a seller calls `request_section`; it stays hidden until an
  admin calls `review_section`. Approving opens the section's first street.
- **street_names**: a seller pays to name a street, for 1, 6 or 12 months. 6 months gets 10% off
  and 12 months 20% off for now (placeholders you can change). An admin turns it on with
  `review_street_name` once paid. Set each street's monthly price in the `streets` table first.
- **shops, stall_bookings**: a seller books a free stall with `book_stall`, one stall per shop,
  up to 3 shops each.
- **products, product_images**: sellers manage their own; photos go in the `product-images`
  bucket under a folder named after their user id.
- **orders, order_items**: `place_order` works out the total from the database prices. Only the
  server (secret key) can mark an order paid.
- **whatsapp_clicks**: each tap on "Order on WhatsApp", so sellers can see interest.
- **waitlist**: anyone can join; only you can read it, in the dashboard.

No payments are taken anywhere yet. The fee, `paid_at` and `payment_ref` fields are ready for later.
