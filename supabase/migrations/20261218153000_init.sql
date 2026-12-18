-- =====================================================================
-- Ahiwa: full database setup for a new Supabase project
-- =====================================================================
-- Paste all of this into Supabase > SQL Editor > New query, then press Run.
-- It is safe to run on an empty project, and safe to run again: it skips
-- whatever already exists and never deletes data.
--
-- What it makes
--   profiles          one row per signed-in person (shopper, seller or admin);
--                     only admins approve new sections and street names
--   halls             the market halls (today just the Main Hall)
--   sections          areas of a hall by trade, e.g. Fashion; sellers can ask
--                     for a new one, and an admin approves it first
--   streets           the walkways in each section, which a seller can pay to name
--   street_names      paid naming of a street after a seller (1, 6 or 12 months)
--   stalls            the spots sellers book; premium ones sit at section entrances
--   categories        the shop categories
--   shops             a seller's shop on a stall (sample shops included)
--   stall_bookings    who booked which stall, and when
--   products          what each shop sells
--   product_images    photos, stored in the "product-images" storage bucket
--   orders, order_items   orders placed in the app (payments come later)
--   whatsapp_clicks   each tap on "Order on WhatsApp", for seller stats
--   waitlist          people who want to sell or shop when Ahiwa launches
--
-- Prices are whole naira (no kobo), matching the app today. Nothing here takes
-- payments yet: the fee and paid_at fields are ready for when payments arrive.
-- Phone numbers are WhatsApp digits with the country code, e.g. 2348012345678.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------

-- Keeps updated_at current on every change.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  phone text check (phone ~ '^[1-9][0-9]{7,14}$'),
  avatar_url text,
  role text not null default 'shopper' check (role in ('shopper', 'seller', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Makes a profile as soon as someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', ''), 40)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Market layout
-- ---------------------------------------------------------------------

create table if not exists public.halls (
  id text primary key,
  name text not null,
  width numeric not null,       -- metres, along x
  length numeric not null,      -- metres, along z
  entrance_z numeric not null,  -- where shoppers start
  is_open boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.sections (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), -- slug, e.g. fashion
  hall_id text not null references public.halls (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'archived')),
  created_by uuid references public.profiles (id) on delete set null, -- the seller who asked for it
  request_note text not null default '' check (char_length(request_note) <= 500),
  creation_fee integer not null default 0 check (creation_fee >= 0), -- naira, set by an admin
  paid_at timestamptz,          -- filled in once the fee is paid
  payment_ref text,             -- receipt or payment reference
  review_note text not null default '',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists sections_name_unique
  on public.sections (hall_id, lower(name)) where status in ('pending', 'approved');

create table if not exists public.streets (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), -- e.g. fashion-walk
  section_id text not null references public.sections (id) on delete cascade,
  default_name text not null,  -- the name shown when nobody has paid to name it
  monthly_price integer not null default 0 check (monthly_price >= 0), -- naira, to name it for a month
  is_nameable boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stalls (
  id text primary key,                       -- e.g. A2-L
  hall_id text not null references public.halls (id) on delete cascade,
  section_id text references public.sections (id) on delete set null,
  is_entrance boolean not null default false, -- premium spot at a section's entrance
  side text not null check (side in ('left', 'right')),
  x numeric not null,
  z numeric not null,
  rotation_y numeric not null default 0,
  tier text not null default 'basic' check (tier in ('basic', 'premium')),
  monthly_price integer not null default 0 check (monthly_price >= 0), -- naira; 0 = free
  is_bookable boolean not null default true, -- premium spots stay off until paid spots exist
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  slug text primary key,
  name text not null unique,
  sort_order int not null default 0
);

-- Paid naming of a street after a seller. Billed for 1, 6 or 12 months,
-- with a discount for paying ahead. An admin turns it on once it is paid.
create table if not exists public.street_names (
  id uuid primary key default gen_random_uuid(),
  street_id text not null references public.streets (id) on delete cascade,
  sponsor_id uuid references public.profiles (id) on delete set null,
  display_name text not null check (char_length(display_name) between 2 and 40), -- e.g. Adaeze Street
  monthly_price integer not null check (monthly_price >= 0), -- naira, copied when requested
  billing_months int not null default 1 check (billing_months in (1, 6, 12)),
  discount_percent int not null default 0 check (discount_percent between 0 and 90),
  amount_due integer generated always as
    ((monthly_price * billing_months * (100 - discount_percent)) / 100) stored,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'expired', 'rejected', 'cancelled')),
  paid_at timestamptz,
  payment_ref text,
  starts_at timestamptz,
  ends_at timestamptz,
  review_note text not null default '',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One live name per street at a time.
create unique index if not exists street_names_one_active
  on public.street_names (street_id) where status = 'active';

-- ---------------------------------------------------------------------
-- Shops and bookings
-- ---------------------------------------------------------------------

create table if not exists public.shops (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), -- slug, e.g. adaeze-fabrics
  owner_id uuid references public.profiles (id) on delete cascade, -- empty for sample shops
  owner_name text not null default '',
  stall_id text unique references public.stalls (id) on delete set null,
  name text not null check (char_length(name) between 1 and 40),
  category text not null references public.categories (name) on update cascade,
  color text not null default '#c2410c' check (color ~ '^#[0-9a-fA-F]{6}$'),
  tagline text not null default '' check (char_length(tagline) <= 120),
  whatsapp text check (whatsapp ~ '^[1-9][0-9]{7,14}$'),
  currency text not null default 'NGN',
  status text not null default 'active' check (status in ('active', 'hidden', 'suspended')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stall_bookings (
  id uuid primary key default gen_random_uuid(),
  stall_id text not null references public.stalls (id) on delete cascade,
  shop_id text references public.shops (id) on delete set null,
  seller_id uuid references public.profiles (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'ended', 'cancelled')),
  price_paid integer not null default 0 check (price_paid >= 0), -- naira
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

-- Only one active booking per stall, so two sellers can't take the same spot.
create unique index if not exists stall_bookings_one_active
  on public.stall_bookings (stall_id) where status = 'active';

-- ---------------------------------------------------------------------
-- Products and photos
-- ---------------------------------------------------------------------

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id text not null references public.shops (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  price integer not null check (price > 0), -- whole naira
  description text not null default '' check (char_length(description) <= 500),
  is_available boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null, -- path inside the product-images bucket: <user id>/<file>
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  shop_id text references public.shops (id) on delete set null, -- kept for the shopper if the shop closes
  shop_name text not null default '',
  shopper_id uuid references public.profiles (id) on delete set null,
  status text not null default 'requested'
    check (status in ('requested', 'confirmed', 'paid', 'delivered', 'cancelled')),
  channel text not null default 'in_app' check (channel in ('in_app', 'whatsapp')),
  contact_name text not null default '' check (char_length(contact_name) <= 60),
  contact_phone text check (contact_phone ~ '^[1-9][0-9]{7,14}$'),
  note text not null default '' check (char_length(note) <= 500),
  total integer not null default 0 check (total >= 0), -- naira
  currency text not null default 'NGN',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  name text not null,                 -- copied at order time, so it survives edits
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 99)
);

create table if not exists public.whatsapp_clicks (
  id uuid primary key default gen_random_uuid(),
  shop_id text not null references public.shops (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  shopper_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Waitlist
-- ---------------------------------------------------------------------

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name text not null default '' check (char_length(name) <= 60),
  interest text not null default 'shopper' check (interest in ('seller', 'shopper', 'both')),
  city text not null default '' check (char_length(city) <= 60),
  created_at timestamptz not null default now()
);
create unique index if not exists waitlist_email_unique on public.waitlist (lower(email));

-- ---------------------------------------------------------------------
-- Indexes for speed as the market grows
-- ---------------------------------------------------------------------

create index if not exists shops_owner_idx on public.shops (owner_id);
create index if not exists shops_category_idx on public.shops (category);
create index if not exists shops_name_trgm on public.shops using gin (lower(name) extensions.gin_trgm_ops);
create index if not exists stalls_hall_idx on public.stalls (hall_id);
create index if not exists stalls_section_idx on public.stalls (section_id);
create index if not exists sections_hall_idx on public.sections (hall_id, sort_order);
create index if not exists sections_created_by_idx on public.sections (created_by);
create index if not exists sections_reviewed_by_idx on public.sections (reviewed_by);
create index if not exists streets_section_idx on public.streets (section_id);
create index if not exists street_names_sponsor_idx on public.street_names (sponsor_id);
create index if not exists street_names_reviewed_by_idx on public.street_names (reviewed_by);
create index if not exists stall_bookings_shop_idx on public.stall_bookings (shop_id);
create index if not exists stall_bookings_seller_idx on public.stall_bookings (seller_id);
create index if not exists products_shop_idx on public.products (shop_id, sort_order);
create index if not exists products_name_trgm on public.products using gin (lower(name) extensions.gin_trgm_ops);
create index if not exists product_images_product_idx on public.product_images (product_id, sort_order);
create index if not exists orders_shop_idx on public.orders (shop_id, created_at desc);
create index if not exists orders_shopper_idx on public.orders (shopper_id, created_at desc);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);
create index if not exists whatsapp_clicks_shop_idx on public.whatsapp_clicks (shop_id, created_at desc);
create index if not exists whatsapp_clicks_product_idx on public.whatsapp_clicks (product_id);
create index if not exists whatsapp_clicks_shopper_idx on public.whatsapp_clicks (shopper_id);

-- ---------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists stalls_updated_at on public.stalls;
create trigger stalls_updated_at before update on public.stalls
  for each row execute function public.set_updated_at();
drop trigger if exists sections_updated_at on public.sections;
create trigger sections_updated_at before update on public.sections
  for each row execute function public.set_updated_at();
drop trigger if exists streets_updated_at on public.streets;
create trigger streets_updated_at before update on public.streets
  for each row execute function public.set_updated_at();
drop trigger if exists street_names_updated_at on public.street_names;
create trigger street_names_updated_at before update on public.street_names
  for each row execute function public.set_updated_at();
drop trigger if exists shops_updated_at on public.shops;
create trigger shops_updated_at before update on public.shops
  for each row execute function public.set_updated_at();
drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();
drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- When a shop is removed, its stall booking ends and the stall is free again.
create or replace function public.end_booking_on_shop_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.stall_bookings
     set status = 'ended', ends_at = now()
   where shop_id = old.id and status = 'active';
  return old;
end;
$$;

drop trigger if exists shops_end_booking on public.shops;
create trigger shops_end_booking before delete on public.shops
  for each row execute function public.end_booking_on_shop_delete();

-- Only the server (service role, e.g. after a payment) may mark an order paid.
create or replace function public.guard_order_paid()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'paid' and old.status <> 'paid'
     and coalesce(auth.role(), '') <> 'service_role'
     and current_user not in ('postgres', 'service_role') then
    raise exception 'Only the payment server can mark an order paid';
  end if;
  return new;
end;
$$;

drop trigger if exists orders_guard_paid on public.orders;
create trigger orders_guard_paid before update on public.orders
  for each row execute function public.guard_order_paid();

-- ---------------------------------------------------------------------
-- Ownership helpers for the security rules
-- ---------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
     where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

create or replace function public.owns_shop(p_shop_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.shops s
     where s.id = p_shop_id and s.owner_id = (select auth.uid())
  );
$$;

create or replace function public.owns_product(p_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.products p
      join public.shops s on s.id = p.shop_id
     where p.id = p_product_id and s.owner_id = (select auth.uid())
  );
$$;

create or replace function public.shop_is_visible(p_shop_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.shops s
     where s.id = p_shop_id
       and (s.status = 'active' or s.owner_id = (select auth.uid()))
  );
$$;

-- ---------------------------------------------------------------------
-- Actions the app calls (these check the rules in one safe step)
-- ---------------------------------------------------------------------

-- Seller sign-up: saves the name and WhatsApp number and makes the person a seller.
create or replace function public.become_seller(p_name text, p_phone text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Please sign in first';
  end if;
  if char_length(trim(coalesce(p_name, ''))) = 0 then
    raise exception 'Please add your name';
  end if;

  insert into public.profiles (id, display_name, phone, role)
  values (v_uid, left(trim(p_name), 40), p_phone, 'seller')
  on conflict (id) do update
     set display_name = excluded.display_name,
         phone = excluded.phone,
         role = case when public.profiles.role = 'admin' then 'admin' else 'seller' end;
end;
$$;

-- Books a free stall and opens the shop on it. Returns the new shop's id.
create or replace function public.book_stall(
  p_stall_id text,
  p_name text,
  p_category text,
  p_color text default '#c2410c',
  p_tagline text default '',
  p_whatsapp text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_profile public.profiles%rowtype;
  v_stall public.stalls%rowtype;
  v_base text;
  v_slug text;
  v_n int := 1;
begin
  if v_uid is null then
    raise exception 'Please sign in first';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.role not in ('seller', 'admin') then
    raise exception 'Please sign up as a seller first';
  end if;

  if (select count(*) from public.shops where owner_id = v_uid) >= 3 then
    raise exception 'You can have up to 3 shops for now';
  end if;

  -- Lock the stall so two people can't book it at the same moment.
  select * into v_stall from public.stalls where id = p_stall_id for update;
  if not found then
    raise exception 'That stall does not exist';
  end if;
  if not v_stall.is_bookable or v_stall.tier <> 'basic' or v_stall.monthly_price > 0 then
    raise exception 'That stall is not open for booking yet';
  end if;
  if exists (select 1 from public.shops where stall_id = p_stall_id)
     or exists (select 1 from public.stall_bookings where stall_id = p_stall_id and status = 'active') then
    raise exception 'Someone has already booked that stall';
  end if;

  -- Make a web-friendly id from the shop name, e.g. "Ada's Fabrics" -> ada-s-fabrics.
  v_base := trim(both '-' from regexp_replace(lower(coalesce(p_name, '')), '[^a-z0-9]+', '-', 'g'));
  if v_base = '' then
    v_base := 'shop';
  end if;
  v_base := left(v_base, 40);
  v_slug := v_base;
  while exists (select 1 from public.shops where id = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into public.shops (id, owner_id, owner_name, stall_id, name, category, color, tagline, whatsapp)
  values (
    v_slug, v_uid, v_profile.display_name, p_stall_id, trim(p_name), p_category,
    coalesce(p_color, '#c2410c'), coalesce(trim(p_tagline), ''),
    coalesce(p_whatsapp, v_profile.phone)
  );

  insert into public.stall_bookings (stall_id, shop_id, seller_id, status, price_paid)
  values (p_stall_id, v_slug, v_uid, 'active', 0);

  return v_slug;
end;
$$;

-- A seller asks for a new section. It stays hidden until an admin approves it.
create or replace function public.request_section(p_name text, p_note text default '')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_base text;
  v_slug text;
  v_n int := 1;
begin
  if v_uid is null then
    raise exception 'Please sign in first';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid and role in ('seller', 'admin')) then
    raise exception 'Please sign up as a seller first';
  end if;
  if char_length(trim(coalesce(p_name, ''))) < 2 then
    raise exception 'Please give the section a name';
  end if;
  if (select count(*) from public.sections where created_by = v_uid and status = 'pending') >= 3 then
    raise exception 'You already have 3 sections waiting for approval';
  end if;
  if exists (select 1 from public.sections
              where hall_id = 'main-hall' and lower(name) = lower(trim(p_name))
                and status in ('pending', 'approved')) then
    raise exception 'That section already exists or is waiting for approval';
  end if;

  v_base := left(trim(both '-' from regexp_replace(lower(p_name), '[^a-z0-9]+', '-', 'g')), 40);
  if v_base = '' then
    v_base := 'section';
  end if;
  v_slug := v_base;
  while exists (select 1 from public.sections where id = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into public.sections (id, hall_id, name, status, created_by, request_note, sort_order)
  values (v_slug, 'main-hall', trim(p_name), 'pending', v_uid, left(coalesce(p_note, ''), 500),
          (select coalesce(max(sort_order), 0) + 1 from public.sections));
  return v_slug;
end;
$$;

-- An admin approves or rejects a section. Approving also opens its first street.
create or replace function public.review_section(p_section_id text, p_approve boolean, p_note text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can approve sections';
  end if;

  update public.sections
     set status = case when p_approve then 'approved' else 'rejected' end,
         review_note = coalesce(p_note, ''),
         reviewed_by = (select auth.uid()),
         reviewed_at = now()
   where id = p_section_id and status = 'pending'
  returning name into v_name;
  if not found then
    raise exception 'No section waiting for approval with that id';
  end if;

  if p_approve then
    insert into public.streets (id, section_id, default_name)
    values (p_section_id || '-walk', p_section_id, v_name || ' Walk')
    on conflict (id) do nothing;
  end if;
end;
$$;

-- A seller asks to name a street after themselves for 1, 6 or 12 months.
-- Discounts for paying ahead are placeholders an admin can change on each row.
create or replace function public.request_street_name(
  p_street_id text,
  p_display_name text,
  p_billing_months int default 1
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_street public.streets%rowtype;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Please sign in first';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid and role in ('seller', 'admin')) then
    raise exception 'Please sign up as a seller first';
  end if;
  if p_billing_months not in (1, 6, 12) then
    raise exception 'Pick 1, 6 or 12 months';
  end if;

  select st.* into v_street
    from public.streets st
    join public.sections se on se.id = st.section_id
   where st.id = p_street_id and st.is_nameable and se.status = 'approved';
  if not found then
    raise exception 'That street cannot be named right now';
  end if;
  if exists (select 1 from public.street_names where street_id = p_street_id and status = 'active') then
    raise exception 'That street already carries a name';
  end if;
  if exists (select 1 from public.street_names
              where street_id = p_street_id and sponsor_id = v_uid and status = 'pending') then
    raise exception 'You already asked for this street';
  end if;

  insert into public.street_names (street_id, sponsor_id, display_name, monthly_price, billing_months, discount_percent)
  values (p_street_id, v_uid, trim(p_display_name), v_street.monthly_price, p_billing_months,
          case p_billing_months when 12 then 20 when 6 then 10 else 0 end)
  returning id into v_id;
  return v_id;
end;
$$;

-- An admin turns a street name on (after payment) or rejects it.
create or replace function public.review_street_name(
  p_id uuid,
  p_approve boolean,
  p_payment_ref text default null,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.street_names%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can approve street names';
  end if;

  select * into v_row from public.street_names where id = p_id and status = 'pending' for update;
  if not found then
    raise exception 'No street name waiting for approval with that id';
  end if;

  if p_approve then
    if exists (select 1 from public.street_names where street_id = v_row.street_id and status = 'active') then
      raise exception 'That street already carries a name';
    end if;
    update public.street_names
       set status = 'active',
           paid_at = coalesce(paid_at, now()),
           payment_ref = coalesce(p_payment_ref, payment_ref),
           starts_at = now(),
           ends_at = now() + make_interval(months => billing_months),
           review_note = coalesce(p_note, ''),
           reviewed_by = (select auth.uid()),
           reviewed_at = now()
     where id = p_id;
  else
    update public.street_names
       set status = 'rejected',
           review_note = coalesce(p_note, ''),
           reviewed_by = (select auth.uid()),
           reviewed_at = now()
     where id = p_id;
  end if;
end;
$$;

-- Ends street names whose time is up. Run it daily (for example with pg_cron),
-- or call it from the app before showing street names.
create or replace function public.expire_street_names()
returns int
language sql
security definer
set search_path = ''
as $$
  with done as (
    update public.street_names
       set status = 'expired'
     where status = 'active' and ends_at <= now()
    returning 1
  )
  select count(*)::int from done;
$$;

-- What each street is called right now: the paid name if one is live, else its default.
create or replace view public.street_labels
with (security_invoker = on) as
select st.id as street_id,
       st.section_id,
       coalesce(sn.display_name, st.default_name) as label,
       sn.id is not null as is_sponsored
  from public.streets st
  left join public.street_names sn
    on sn.street_id = st.id and sn.status = 'active' and sn.ends_at > now();

-- Places an order in the app. Prices come from the database, not the phone.
-- p_items looks like: [{"product_id": "...", "quantity": 2}, ...]
create or replace function public.place_order(
  p_shop_id text,
  p_items jsonb,
  p_contact_name text default '',
  p_contact_phone text default null,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_order_id uuid;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty int;
  v_total integer := 0;
begin
  if v_uid is null then
    raise exception 'Please sign in to order';
  end if;
  if not exists (select 1 from public.shops where id = p_shop_id and status = 'active') then
    raise exception 'That shop is not open';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one product';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'Too many products in one order';
  end if;

  insert into public.orders (shop_id, shop_name, shopper_id, channel, contact_name, contact_phone, note)
  values (p_shop_id, (select name from public.shops where id = p_shop_id), v_uid, 'in_app', left(coalesce(p_contact_name, ''), 60), p_contact_phone,
          left(coalesce(p_note, ''), 500))
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := coalesce((v_item ->> 'quantity')::int, 1);
    if v_qty < 1 or v_qty > 99 then
      raise exception 'Quantity must be between 1 and 99';
    end if;

    select * into v_product from public.products
     where id = (v_item ->> 'product_id')::uuid and shop_id = p_shop_id and is_available;
    if not found then
      raise exception 'A product in this order is not available';
    end if;

    insert into public.order_items (order_id, product_id, name, unit_price, quantity)
    values (v_order_id, v_product.id, v_product.name, v_product.price, v_qty);
    v_total := v_total + v_product.price * v_qty;
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

-- ---------------------------------------------------------------------
-- Security rules (row level security) on every table
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.halls enable row level security;
alter table public.stalls enable row level security;
alter table public.categories enable row level security;
alter table public.sections enable row level security;
alter table public.streets enable row level security;
alter table public.street_names enable row level security;
alter table public.shops enable row level security;
alter table public.stall_bookings enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.whatsapp_clicks enable row level security;
alter table public.waitlist enable row level security;

-- profiles: you see and edit only your own profile.
drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- halls, stalls, categories: anyone can look; changes are made in the dashboard.
drop policy if exists "halls: public read" on public.halls;
create policy "halls: public read" on public.halls for select to anon, authenticated using (true);
drop policy if exists "stalls: public read" on public.stalls;
create policy "stalls: public read" on public.stalls for select to anon, authenticated using (true);
drop policy if exists "categories: public read" on public.categories;
create policy "categories: public read" on public.categories for select to anon, authenticated using (true);

-- profiles: admins can see everyone (to review requests).
drop policy if exists "profiles: admin read" on public.profiles;
create policy "profiles: admin read" on public.profiles
  for select to authenticated using (public.is_admin());

-- sections: approved ones are public; sellers see their own requests; admins see all.
-- New sections come in through request_section() and are approved with review_section().
drop policy if exists "sections: public read" on public.sections;
create policy "sections: public read" on public.sections
  for select to anon, authenticated
  using (status = 'approved' or created_by = (select auth.uid()) or public.is_admin());
drop policy if exists "sections: admin update" on public.sections;
create policy "sections: admin update" on public.sections
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- streets: public in approved sections; admins set prices.
drop policy if exists "streets: public read" on public.streets;
create policy "streets: public read" on public.streets
  for select to anon, authenticated
  using (exists (select 1 from public.sections se
                  where se.id = section_id and (se.status = 'approved' or public.is_admin())));
drop policy if exists "streets: admin update" on public.streets;
create policy "streets: admin update" on public.streets
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- street_names: live names are public; sponsors see their own; admins see and edit all.
drop policy if exists "street names: read" on public.street_names;
create policy "street names: read" on public.street_names
  for select to anon, authenticated
  using (status = 'active' or sponsor_id = (select auth.uid()) or public.is_admin());
drop policy if exists "street names: admin update" on public.street_names;
create policy "street names: admin update" on public.street_names
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- stalls: admins can change prices and which ones are open.
drop policy if exists "stalls: admin update" on public.stalls;
create policy "stalls: admin update" on public.stalls
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- shops: open shops are public; owners also see their hidden ones and edit their own.
drop policy if exists "shops: public read" on public.shops;
create policy "shops: public read" on public.shops
  for select to anon, authenticated
  using (status = 'active' or owner_id = (select auth.uid()));
drop policy if exists "shops: owner update" on public.shops;
create policy "shops: owner update" on public.shops
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
drop policy if exists "shops: owner delete" on public.shops;
create policy "shops: owner delete" on public.shops
  for delete to authenticated using (owner_id = (select auth.uid()));

-- stall_bookings: sellers see their own bookings.
drop policy if exists "bookings: read own" on public.stall_bookings;
create policy "bookings: read own" on public.stall_bookings
  for select to authenticated using (seller_id = (select auth.uid()));

-- products: public when the shop is visible; owners add, edit and remove their own.
drop policy if exists "products: public read" on public.products;
create policy "products: public read" on public.products
  for select to anon, authenticated using (public.shop_is_visible(shop_id));
drop policy if exists "products: owner insert" on public.products;
create policy "products: owner insert" on public.products
  for insert to authenticated with check (public.owns_shop(shop_id));
drop policy if exists "products: owner update" on public.products;
create policy "products: owner update" on public.products
  for update to authenticated
  using (public.owns_shop(shop_id)) with check (public.owns_shop(shop_id));
drop policy if exists "products: owner delete" on public.products;
create policy "products: owner delete" on public.products
  for delete to authenticated using (public.owns_shop(shop_id));

-- product_images: same as products.
drop policy if exists "images: public read" on public.product_images;
create policy "images: public read" on public.product_images
  for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and public.shop_is_visible(p.shop_id)));
drop policy if exists "images: owner insert" on public.product_images;
create policy "images: owner insert" on public.product_images
  for insert to authenticated
  with check (public.owns_product(product_id)
              and split_part(storage_path, '/', 1) = (select auth.uid())::text);
drop policy if exists "images: owner update" on public.product_images;
create policy "images: owner update" on public.product_images
  for update to authenticated
  using (public.owns_product(product_id))
  with check (public.owns_product(product_id)
              and split_part(storage_path, '/', 1) = (select auth.uid())::text);
drop policy if exists "images: owner delete" on public.product_images;
create policy "images: owner delete" on public.product_images
  for delete to authenticated using (public.owns_product(product_id));

-- orders: shoppers see their own; sellers see and update orders for their shops.
-- New orders go through place_order(), so there is no direct insert.
drop policy if exists "orders: shopper read" on public.orders;
create policy "orders: shopper read" on public.orders
  for select to authenticated using (shopper_id = (select auth.uid()));
drop policy if exists "orders: seller read" on public.orders;
create policy "orders: seller read" on public.orders
  for select to authenticated using (public.owns_shop(shop_id));
drop policy if exists "orders: seller update" on public.orders;
create policy "orders: seller update" on public.orders
  for update to authenticated
  using (public.owns_shop(shop_id)) with check (public.owns_shop(shop_id));

drop policy if exists "order items: read" on public.order_items;
create policy "order items: read" on public.order_items
  for select to authenticated
  using (exists (
    select 1 from public.orders o
     where o.id = order_id
       and (o.shopper_id = (select auth.uid()) or public.owns_shop(o.shop_id))
  ));

-- whatsapp_clicks: anyone can record a tap; only the shop owner sees them.
drop policy if exists "clicks: anyone records" on public.whatsapp_clicks;
create policy "clicks: anyone records" on public.whatsapp_clicks
  for insert to anon, authenticated
  with check (
    (shopper_id is null or shopper_id = (select auth.uid()))
    and exists (select 1 from public.shops s where s.id = shop_id and s.status = 'active')
  );
drop policy if exists "clicks: owner read" on public.whatsapp_clicks;
create policy "clicks: owner read" on public.whatsapp_clicks
  for select to authenticated using (public.owns_shop(shop_id));

-- waitlist: anyone can join; nobody can read it from the app (use the dashboard).
drop policy if exists "waitlist: anyone joins" on public.waitlist;
create policy "waitlist: anyone joins" on public.waitlist
  for insert to anon, authenticated with check (true);

-- ---------------------------------------------------------------------
-- Grants (new Supabase projects need these spelled out)
-- ---------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

grant select on public.halls, public.stalls, public.categories, public.shops,
                public.products, public.product_images,
                public.sections, public.streets, public.street_names, public.street_labels
  to anon, authenticated;

-- Admin-only edits (the rules above stop everyone else).
grant update (status, creation_fee, paid_at, payment_ref, review_note, sort_order) on public.sections to authenticated;
grant update (default_name, monthly_price, is_nameable) on public.streets to authenticated;
grant update (status, monthly_price, billing_months, discount_percent, paid_at, payment_ref, starts_at, ends_at, review_note)
  on public.street_names to authenticated;
grant update (section_id, is_entrance, tier, monthly_price, is_bookable) on public.stalls to authenticated;

grant select on public.profiles, public.stall_bookings, public.orders,
                public.order_items, public.whatsapp_clicks
  to authenticated;

-- Only these columns can be edited from the app; the rest go through the actions above.
grant update (display_name, phone, avatar_url) on public.profiles to authenticated;
grant update (name, category, color, tagline, whatsapp, status) on public.shops to authenticated;
grant delete on public.shops to authenticated;
grant insert, update, delete on public.products, public.product_images to authenticated;
grant update (status) on public.orders to authenticated;
grant insert on public.whatsapp_clicks, public.waitlist to anon, authenticated;

-- The server key (service role) can do everything; keep it off phones and out of Vercel's VITE_ settings.
grant all on all tables in schema public to service_role;

-- Functions: only signed-in people can call the actions.
revoke execute on function public.become_seller(text, text) from public, anon;
revoke execute on function public.book_stall(text, text, text, text, text, text) from public, anon;
revoke execute on function public.place_order(text, jsonb, text, text, text) from public, anon;
grant execute on function public.become_seller(text, text) to authenticated, service_role;
grant execute on function public.book_stall(text, text, text, text, text, text) to authenticated, service_role;
grant execute on function public.place_order(text, jsonb, text, text, text) to authenticated, service_role;

revoke execute on function public.request_section(text, text) from public, anon;
revoke execute on function public.review_section(text, boolean, text) from public, anon;
revoke execute on function public.request_street_name(text, text, int) from public, anon;
revoke execute on function public.review_street_name(uuid, boolean, text, text) from public, anon;
revoke execute on function public.expire_street_names() from public, anon, authenticated;
grant execute on function public.request_section(text, text) to authenticated, service_role;
grant execute on function public.review_section(text, boolean, text) to authenticated, service_role;
grant execute on function public.request_street_name(text, text, int) to authenticated, service_role;
grant execute on function public.review_street_name(uuid, boolean, text, text) to authenticated, service_role;
grant execute on function public.expire_street_names() to service_role;
grant execute on function public.is_admin() to anon, authenticated, service_role;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.end_booking_on_shop_delete() from public, anon, authenticated;
grant execute on function public.owns_shop(text), public.owns_product(uuid), public.shop_is_visible(text)
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Photo storage
-- ---------------------------------------------------------------------
-- Public bucket: anyone can view photos by link. Sellers upload only into
-- their own folder, named after their user id: <user id>/<file>.jpg

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "product images: owner read" on storage.objects;
create policy "product images: owner read" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "product images: owner upload" on storage.objects;
create policy "product images: owner upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "product images: owner update" on storage.objects;
create policy "product images: owner update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "product images: owner delete" on storage.objects;
create policy "product images: owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------
-- Starting data: the Main Hall, its 8 stalls, categories and 5 sample shops
-- ---------------------------------------------------------------------

insert into public.halls (id, name, width, length, entrance_z, sort_order)
values ('main-hall', 'Main Hall', 24, 44, 22, 0)
on conflict (id) do nothing;

-- Five starter sections, each with one street that a seller can pay to name.
insert into public.sections (id, hall_id, name, status, sort_order)
values
  ('fashion', 'main-hall', 'Fashion', 'approved', 1),
  ('phones-gadgets', 'main-hall', 'Phones & Gadgets', 'approved', 2),
  ('food', 'main-hall', 'Food', 'approved', 3),
  ('beauty', 'main-hall', 'Beauty', 'approved', 4),
  ('crafts', 'main-hall', 'Crafts', 'approved', 5)
on conflict (id) do nothing;

insert into public.streets (id, section_id, default_name)
values
  ('fashion-walk', 'fashion', 'Fashion Walk'),
  ('phones-gadgets-walk', 'phones-gadgets', 'Phones & Gadgets Walk'),
  ('food-walk', 'food', 'Food Walk'),
  ('beauty-walk', 'beauty', 'Beauty Walk'),
  ('crafts-walk', 'crafts', 'Crafts Walk')
on conflict (id) do nothing;

-- The 8 stalls the app shows today. Rows 3 and 4 sit by the entrance: premium,
-- not bookable until paid spots open. Each sample shop's stall is in its section.
insert into public.stalls (id, hall_id, section_id, is_entrance, side, x, z, rotation_y, tier, is_bookable)
values
  ('A1-L', 'main-hall', null,             false, 'left',  -7, -14,  1.5707963, 'basic',   true),
  ('A1-R', 'main-hall', 'beauty',         false, 'right',  7, -14, -1.5707963, 'basic',   true),
  ('A2-L', 'main-hall', 'crafts',         false, 'left',  -7,  -6,  1.5707963, 'basic',   true),
  ('A2-R', 'main-hall', null,             false, 'right',  7,  -6, -1.5707963, 'basic',   true),
  ('A3-L', 'main-hall', 'fashion',        true,  'left',  -7,   2,  1.5707963, 'premium', false),
  ('A3-R', 'main-hall', 'food',           true,  'right',  7,   2, -1.5707963, 'premium', false),
  ('A4-L', 'main-hall', null,             true,  'left',  -7,  10,  1.5707963, 'premium', false),
  ('A4-R', 'main-hall', 'phones-gadgets', true,  'right',  7,  10, -1.5707963, 'premium', false)
on conflict (id) do nothing;

insert into public.categories (slug, name, sort_order)
values
  ('fashion', 'Fashion', 1),
  ('food-drinks', 'Food & Drinks', 2),
  ('art-craft', 'Art & Craft', 3),
  ('electronics', 'Electronics', 4),
  ('beauty', 'Beauty', 5),
  ('books', 'Books', 6),
  ('home', 'Home', 7),
  ('services', 'Services', 8)
on conflict (slug) do nothing;

-- Sample shops have no owner and no WhatsApp number. Delete them once real sellers arrive:
--   delete from public.shops where is_sample;
insert into public.shops (id, owner_name, stall_id, name, category, color, tagline, is_sample)
values
  ('adaeze-fabrics', 'Adaeze', 'A3-L', 'Adaeze''s Fabrics', 'Fashion', '#c2410c',
   'Ankara, George and lace, cut to order.', true),
  ('mama-ekaette-kitchen', 'Ekaette', 'A3-R', 'Mama Ekaette Kitchen', 'Food & Drinks', '#15803d',
   'Afang, edikang ikong and fresh palm wine.', true),
  ('uli-art-house', 'Chidi', 'A2-L', 'Uli Art House', 'Art & Craft', '#7c3aed',
   'Paintings and carvings inspired by uli and nsibidi.', true),
  ('gadget-corner', 'Tunde', 'A4-R', 'Gadget Corner', 'Electronics', '#0369a1',
   'Phones, chargers and accessories.', true),
  ('shea-glow', 'Amina', 'A1-R', 'Shea Glow', 'Beauty', '#be185d',
   'Raw shea butter and black soap, handmade.', true)
on conflict (id) do nothing;

insert into public.stall_bookings (stall_id, shop_id, status)
select s.stall_id, s.id, 'active'
  from public.shops s
 where s.is_sample
   and not exists (select 1 from public.stall_bookings b where b.stall_id = s.stall_id and b.status = 'active');

insert into public.products (shop_id, name, price, description, sort_order)
select v.shop_id, v.name, v.price, v.description, v.sort_order
  from (values
    ('adaeze-fabrics', 'Ankara print (6 yards)', 18000, 'Bright wax print cotton, enough for a gown or shirt and trousers.', 1),
    ('adaeze-fabrics', 'George wrapper', 65000, 'Heavy silk George for weddings and big days.', 2),
    ('adaeze-fabrics', 'Lace bundle', 42000, 'Swiss-style voile lace, 5 yards.', 3),
    ('mama-ekaette-kitchen', 'Afang soup (2 litres)', 9500, 'Cooked fresh with periwinkle and assorted meat.', 1),
    ('mama-ekaette-kitchen', 'Edikang ikong (2 litres)', 11000, 'Ugu and waterleaf soup, rich and thick.', 2),
    ('mama-ekaette-kitchen', 'Palm wine (1 litre)', 2500, 'Fresh tapped this morning.', 3),
    ('uli-art-house', 'Uli canvas print', 25000, 'Uli line art printed on canvas, 60 by 40 cm.', 1),
    ('uli-art-house', 'Carved wooden mask', 38000, 'Hand carved from hardwood.', 2),
    ('gadget-corner', 'Fast charger 30W', 8500, 'USB-C fast charger for phones.', 1),
    ('gadget-corner', 'Wireless earbuds', 22000, 'Bluetooth earbuds with charging case.', 2),
    ('gadget-corner', 'Power bank 20,000 mAh', 19500, 'Charges a phone about four times. Good for NEPA days.', 3),
    ('shea-glow', 'Raw shea butter (500g)', 4500, 'Unrefined shea butter for skin and hair.', 1),
    ('shea-glow', 'African black soap', 2000, 'Handmade ose dudu.', 2)
  ) as v (shop_id, name, price, description, sort_order)
 where not exists (
   select 1 from public.products p where p.shop_id = v.shop_id and p.name = v.name
 );

-- ---------------------------------------------------------------------
-- Make yourself an admin (run once, after you sign up in the app):
--   update public.profiles set role = 'admin'
--    where id = (select id from auth.users where email = 'your-email@example.com');
-- ---------------------------------------------------------------------

-- Done. Check Table Editor: you should see 15 tables, 5 sections, 8 stalls and 5 sample shops.
