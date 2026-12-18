-- Draft database for Ahiwa on a free Supabase project. Not applied anywhere yet.
-- It matches the shapes in src/lib/store.js, so moving from browser storage to
-- a shared database means rewriting that one file.

create table sellers (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  phone text not null check (phone ~ '^[1-9][0-9]{7,14}$'), -- WhatsApp digits with country code
  email text,
  created_at timestamptz not null default now()
);

create table shops (
  id text primary key, -- slug, e.g. adaeze-fabrics
  seller_id uuid not null references sellers (id) on delete cascade,
  slot_id text not null unique, -- one shop per stall, e.g. A2-L
  name text not null check (char_length(name) between 1 and 40),
  category text not null,
  color text not null,
  tagline text not null default '',
  whatsapp text check (whatsapp ~ '^[1-9][0-9]{7,14}$'),
  currency text not null default 'NGN',
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  shop_id text not null references shops (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  price integer not null check (price > 0), -- whole naira
  description text not null default '',
  image_url text, -- a file in a Supabase Storage bucket
  created_at timestamptz not null default now()
);

-- Anyone can browse; only a seller can change their own rows.
alter table sellers enable row level security;
alter table shops enable row level security;
alter table products enable row level security;

create policy "sellers read own" on sellers for select using (auth.uid() = id);
create policy "sellers write own" on sellers for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "shops are public" on shops for select using (true);
create policy "sellers manage own shops" on shops for all
  using (auth.uid() = seller_id) with check (auth.uid() = seller_id);

create policy "products are public" on products for select using (true);
create policy "sellers manage own products" on products for all
  using (exists (select 1 from shops s where s.id = shop_id and s.seller_id = auth.uid()))
  with check (exists (select 1 from shops s where s.id = shop_id and s.seller_id = auth.uid()));

-- Note: premium stalls (rows nearest the entrance) should be blocked here too
-- until paid spots exist, e.g. with a stalls table that has a tier column.
