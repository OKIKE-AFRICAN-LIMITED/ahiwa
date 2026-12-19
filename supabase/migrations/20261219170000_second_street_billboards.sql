-- Second Street and billboards.
-- 1. Second Street: a new approved section with its street, and eight free
--    basic stalls (B1-L .. B4-R), bookable like the hall's basic stalls.
-- 2. Billboards: one row per board spot in the 3D market (the spots are fixed
--    in src/data/market.js). Everyone sees the boards that are switched on;
--    only admins see the rest and change them.

insert into public.sections (id, hall_id, name, status, sort_order, review_note, reviewed_at)
values ('second-street', 'main-hall', 'Second Street', 'approved', 6, 'Added with the new street', now())
on conflict (id) do nothing;

insert into public.streets (id, section_id, default_name, monthly_price, is_nameable)
values ('second-street', 'second-street', 'Second Street', 0, true)
on conflict (id) do nothing;

-- North side ("left") faces south onto the street; south side ("right") faces north.
insert into public.stalls (id, hall_id, section_id, is_entrance, side, x, z, rotation_y, tier, monthly_price, is_bookable)
select 'B' || c.n || '-' || s.code, 'main-hall', 'second-street', false, s.side, c.x, s.z, s.ry, 'basic', 0, true
  from (values (1, 18), (2, 26), (3, 34), (4, 42)) as c (n, x)
 cross join (values ('L', 'left', -33, 0::numeric), ('R', 'right', -19, 3.1415927::numeric)) as s (code, side, z, ry)
on conflict (id) do nothing;

create table if not exists public.billboards (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), -- the spot, e.g. hall-west
  headline text not null default '' check (char_length(headline) <= 40),
  body text not null default '' check (char_length(body) <= 90),
  cta text not null default '' check (char_length(cta) <= 40), -- the line in the pale band at the bottom
  link text check (link is null or link ~ '^https://\S+$'), -- opens when a shopper taps the board
  image_path text check (image_path is null or char_length(image_path) <= 200), -- a picture in the product-images bucket, instead of the painted board
  color text not null default '#9a3412' check (color ~ '^#[0-9a-fA-F]{6}$'),
  is_on boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists billboards_updated_at on public.billboards;
create trigger billboards_updated_at before update on public.billboards
  for each row execute function public.set_updated_at();

alter table public.billboards enable row level security;

drop policy if exists "billboards: read" on public.billboards;
create policy "billboards: read" on public.billboards
  for select to anon, authenticated using (is_on or public.is_admin());
drop policy if exists "billboards: admin update" on public.billboards;
create policy "billboards: admin update" on public.billboards
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.billboards to anon, authenticated;
grant update (headline, body, cta, link, image_path, color, is_on) on public.billboards to authenticated;
grant all on public.billboards to service_role;

insert into public.billboards (id, headline, body, cta, link, color, sort_order) values
  ('hall-west', 'Book a free stall', 'Sell on Ahiwa: your shop in the 3D market, orders on WhatsApp.', 'Tap “Sell here” to start', null, '#9a3412', 1),
  ('hall-east', 'OKIKE Studio', 'Design, motion and software for African brands.', 'studio.okikeenterprises.com', 'https://studio.okikeenterprises.com', '#1b1410', 2),
  ('street-north', 'Welcome to Second Street', 'New stalls, free while Ahiwa launches.', 'Book one from “Sell here”', null, '#15803d', 3),
  ('street-south', 'Your brand here', 'Billboard spots in the market are coming soon.', 'Ask Ahiwa about advertising', null, '#0369a1', 4),
  ('street-end', 'OKIKE Academy', 'Learn tech skills at your own pace.', 'academy.okikeenterprises.com', 'https://academy.okikeenterprises.com', '#7c3aed', 5)
on conflict (id) do nothing;
