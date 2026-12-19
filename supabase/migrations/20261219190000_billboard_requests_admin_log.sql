-- Billboard requests, an admin activity log, and security fixes.
--
-- 1. Security fixes from Supabase's security check:
--    - The four helper functions the security rules use (is_admin, owns_shop,
--      owns_product, shop_is_visible) move out of the public API into a
--      "private" schema. The rules keep working; nobody can call them as
--      /rest/v1/rpc/... any more.
--    - Admin powers need two-step sign-in once an admin has set it up: an admin
--      with a verified authenticator app counts as an admin only in a session
--      that passed its code (aal2). An admin without one works as before until
--      they set one up in the admin app.
-- 2. admin_log: every change an admin makes to shops, stalls, sections,
--    streets, street names, bookings, billboards, billboard requests or
--    profiles is written down (who, when, what changed). Only admins read it;
--    nobody can change or delete it through the API.
-- 3. Billboard requests: a signed-in business picks a board, uploads its
--    design to the private "billboard-designs" storage bucket, and adds a link,
--    dates and a WhatsApp number. An admin approves or turns it down. Only
--    approved designs can be seen by anyone but the business and admins, and
--    the market shows a design only on its approved dates.

-- ---------------------------------------------------------------------
-- 1. Helpers out of the public API
-- ---------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

alter function public.is_admin() set schema private;
alter function public.owns_shop(text) set schema private;
alter function public.owns_product(uuid) set schema private;
alter function public.shop_is_visible(text) set schema private;

-- Security rules point at the functions themselves, so they follow the move.
-- Functions that call is_admin() by name are rewritten to the new place.
do $$
declare
  f record;
begin
  for f in
    select p.oid
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prosrc like '%public.is_admin()%'
  loop
    execute replace(pg_get_functiondef(f.oid), 'public.is_admin()', 'private.is_admin()');
  end loop;
end $$;

-- An admin with a verified authenticator app must have passed its code in
-- this session (aal2) to use admin powers.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
     where p.id = (select auth.uid()) and p.role = 'admin'
  )
  and (
    coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
    or not exists (
      select 1 from auth.mfa_factors f
       where f.user_id = (select auth.uid()) and f.status = 'verified'
    )
  );
$$;

grant execute on function private.is_admin(), private.owns_shop(text), private.owns_product(uuid), private.shop_is_visible(text)
  to anon, authenticated, service_role;

-- Whether the signed-in admin still has to pass a two-step code: true for an
-- admin with an authenticator app in a session that hasn't passed its code.
create or replace function public.admin_needs_code()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
     where p.id = (select auth.uid()) and p.role = 'admin'
  )
  and coalesce((select auth.jwt()) ->> 'aal', 'aal1') <> 'aal2'
  and exists (
    select 1 from auth.mfa_factors f
     where f.user_id = (select auth.uid()) and f.status = 'verified'
  );
$$;
revoke all on function public.admin_needs_code() from public, anon;
grant execute on function public.admin_needs_code() to authenticated;

-- ---------------------------------------------------------------------
-- 2. Admin activity log
-- ---------------------------------------------------------------------

create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin_id uuid not null,
  action text not null, -- insert, update or delete
  target_table text not null,
  target_id text,
  changes jsonb not null default '{}' -- for an update: { column: { from, to } }; otherwise the row
);
create index if not exists admin_log_at on public.admin_log (at desc);

alter table public.admin_log enable row level security;
revoke all on public.admin_log from public, anon, authenticated;
grant select on public.admin_log to authenticated;
grant all on public.admin_log to service_role;

drop policy if exists "admin log: admin read" on public.admin_log;
create policy "admin log: admin read" on public.admin_log
  for select to authenticated using ((select private.is_admin()));

create or replace function private.log_admin_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_changes jsonb;
begin
  if (select auth.uid()) is null or not private.is_admin() then
    return null;
  end if;
  v_old := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(n.key, jsonb_build_object('from', o.value, 'to', n.value)), '{}'::jsonb)
      into v_changes
      from jsonb_each(v_new) n
      left join jsonb_each(v_old) o on o.key = n.key
     where n.value is distinct from o.value and n.key <> 'updated_at';
    if v_changes = '{}'::jsonb then
      return null;
    end if;
  else
    v_changes := coalesce(v_new, v_old);
  end if;
  insert into public.admin_log (admin_id, action, target_table, target_id, changes)
  values ((select auth.uid()), lower(tg_op), tg_table_name, coalesce(v_new ->> 'id', v_old ->> 'id'), v_changes);
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['shops', 'stalls', 'sections', 'streets', 'street_names', 'stall_bookings', 'billboards', 'profiles']
  loop
    execute format('drop trigger if exists %I on public.%I', t || '_admin_log', t);
    execute format(
      'create trigger %I after insert or update or delete on public.%I for each row execute function private.log_admin_change()',
      t || '_admin_log', t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 3. Billboard requests
-- ---------------------------------------------------------------------

create table if not exists public.billboard_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  spot_id text not null references public.billboards (id),
  business_name text not null check (char_length(business_name) between 2 and 60),
  whatsapp text not null check (whatsapp ~ '^[0-9]{7,15}$'),
  link text check (link is null or (link ~ '^https://\S+$' and char_length(link) <= 300)),
  note text not null default '' check (char_length(note) <= 300),
  image_path text not null unique check (char_length(image_path) <= 200),
  start_date date not null,
  end_date date not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled', 'removed')),
  review_note text not null default '' check (char_length(review_note) <= 300),
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date and end_date - start_date <= 92)
);
create index if not exists billboard_requests_spot on public.billboard_requests (spot_id, status);
create index if not exists billboard_requests_user on public.billboard_requests (user_id);

drop trigger if exists billboard_requests_updated_at on public.billboard_requests;
create trigger billboard_requests_updated_at before update on public.billboard_requests
  for each row execute function public.set_updated_at();
drop trigger if exists billboard_requests_admin_log on public.billboard_requests;
create trigger billboard_requests_admin_log after insert or update or delete on public.billboard_requests
  for each row execute function private.log_admin_change();

alter table public.billboard_requests enable row level security;
revoke all on public.billboard_requests from public, anon, authenticated;
grant select on public.billboard_requests to authenticated;
grant all on public.billboard_requests to service_role;

drop policy if exists "billboard requests: own or admin read" on public.billboard_requests;
create policy "billboard requests: own or admin read" on public.billboard_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
-- No insert, update or delete rules: changes go through the functions below.

-- Today's date in Lagos, which is when a booking's days start and end.
create or replace function private.lagos_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Africa/Lagos')::date;
$$;
grant execute on function private.lagos_today() to anon, authenticated, service_role;

-- Whether a design file belongs to an approved request (anyone may see those).
create or replace function private.is_approved_design(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.billboard_requests r
     where r.image_path = p_name and r.status = 'approved'
  );
$$;

-- Whether a design file is waiting or approved (its owner can't delete it then).
create or replace function private.design_in_use(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.billboard_requests r
     where r.image_path = p_name and r.status in ('pending', 'approved')
  );
$$;
grant execute on function private.is_approved_design(text), private.design_in_use(text) to anon, authenticated, service_role;

-- A business asks for a board. Returns the request's id.
create or replace function public.request_billboard(
  p_spot_id text,
  p_image_path text,
  p_business_name text,
  p_whatsapp text,
  p_link text,
  p_start date,
  p_end date,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_today date := private.lagos_today();
  v_phone text := regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g');
  v_link text := nullif(trim(coalesce(p_link, '')), '');
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Please sign in first.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.billboards b where b.id = p_spot_id and b.is_on) then
    raise exception 'That billboard isn’t taking bookings.' using errcode = '22023';
  end if;
  if p_image_path is null or split_part(p_image_path, '/', 1) <> v_uid::text
     or not exists (select 1 from storage.objects o where o.bucket_id = 'billboard-designs' and o.name = p_image_path) then
    raise exception 'Upload your design first.' using errcode = '22023';
  end if;
  if p_start is null or p_end is null or p_start < v_today then
    raise exception 'Pick dates from today on.' using errcode = '22023';
  end if;
  if p_start > v_today + 180 then
    raise exception 'Pick a start date within the next six months.' using errcode = '22023';
  end if;
  if p_end < p_start or p_end - p_start > 92 then
    raise exception 'A booking can run from one day to three months.' using errcode = '22023';
  end if;
  if v_link is not null and v_link !~ '^https://\S+$' then
    raise exception 'A link must start with https:// and have no spaces.' using errcode = '22023';
  end if;
  if (select count(*) from public.billboard_requests r where r.user_id = v_uid and r.status = 'pending') >= 3 then
    raise exception 'You already have three requests waiting. Wait for an answer, or cancel one.' using errcode = '22023';
  end if;
  insert into public.billboard_requests (user_id, spot_id, business_name, whatsapp, link, note, image_path, start_date, end_date)
  values (v_uid, p_spot_id, trim(p_business_name), v_phone, v_link, trim(coalesce(p_note, '')), p_image_path, p_start, p_end)
  returning id into v_id;
  return v_id;
end;
$$;

-- A business cancels its own request while it's still waiting.
create or replace function public.cancel_billboard_request(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.billboard_requests
     set status = 'cancelled'
   where id = p_id and user_id = (select auth.uid()) and status = 'pending';
  if not found then
    raise exception 'That request can’t be cancelled.' using errcode = '22023';
  end if;
end;
$$;

-- An admin approves or turns down a waiting request, or takes down an
-- approved one. Two approved bookings of the same board can't overlap.
create or replace function public.review_billboard_request(p_id uuid, p_action text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.billboard_requests;
begin
  if not private.is_admin() then
    raise exception 'Only an admin can do that.' using errcode = '42501';
  end if;
  select * into r from public.billboard_requests where id = p_id for update;
  if not found then
    raise exception 'That request no longer exists.' using errcode = '22023';
  end if;
  if p_action = 'approve' then
    if r.status <> 'pending' then
      raise exception 'Only a waiting request can be approved.' using errcode = '22023';
    end if;
    if r.end_date < private.lagos_today() then
      raise exception 'Its dates have already passed.' using errcode = '22023';
    end if;
    if exists (
      select 1 from public.billboard_requests o
       where o.spot_id = r.spot_id and o.status = 'approved' and o.id <> r.id
         and daterange(o.start_date, o.end_date, '[]') && daterange(r.start_date, r.end_date, '[]')
    ) then
      raise exception 'Another approved design already has that board on some of those days.' using errcode = '22023';
    end if;
    update public.billboard_requests
       set status = 'approved', review_note = left(coalesce(p_note, ''), 300), reviewed_by = (select auth.uid()), reviewed_at = now()
     where id = p_id;
  elsif p_action = 'reject' then
    if r.status <> 'pending' then
      raise exception 'Only a waiting request can be turned down.' using errcode = '22023';
    end if;
    update public.billboard_requests
       set status = 'rejected', review_note = left(coalesce(p_note, ''), 300), reviewed_by = (select auth.uid()), reviewed_at = now()
     where id = p_id;
  elsif p_action = 'remove' then
    if r.status <> 'approved' then
      raise exception 'Only an approved design can be taken down.' using errcode = '22023';
    end if;
    update public.billboard_requests
       set status = 'removed', review_note = left(coalesce(p_note, ''), 300), reviewed_by = (select auth.uid()), reviewed_at = now()
     where id = p_id;
  else
    raise exception 'Unknown action.' using errcode = '22023';
  end if;
end;
$$;

-- What the market shows today: the approved design on each board, if any.
create or replace function public.billboard_ads_now()
returns table (spot_id text, image_path text, link text, end_date date)
language sql
stable
security definer
set search_path = ''
as $$
  select r.spot_id, r.image_path, r.link, r.end_date
    from public.billboard_requests r
    join public.billboards b on b.id = r.spot_id and b.is_on
   where r.status = 'approved'
     and private.lagos_today() between r.start_date and r.end_date;
$$;

-- Days already booked on each board, so a business can pick free dates.
-- Only the boards and dates show, not who booked them.
create or replace function public.billboard_booked_dates()
returns table (spot_id text, start_date date, end_date date)
language sql
stable
security definer
set search_path = ''
as $$
  select r.spot_id, r.start_date, r.end_date
    from public.billboard_requests r
   where r.status = 'approved' and r.end_date >= private.lagos_today()
   order by r.spot_id, r.start_date;
$$;

revoke all on function public.request_billboard(text, text, text, text, text, date, date, text) from public, anon;
revoke all on function public.cancel_billboard_request(uuid) from public, anon;
revoke all on function public.review_billboard_request(uuid, text, text) from public, anon;
revoke all on function public.billboard_ads_now() from public;
revoke all on function public.billboard_booked_dates() from public;
grant execute on function public.request_billboard(text, text, text, text, text, date, date, text) to authenticated;
grant execute on function public.cancel_billboard_request(uuid) to authenticated;
grant execute on function public.review_billboard_request(uuid, text, text) to authenticated;
grant execute on function public.billboard_ads_now() to anon, authenticated;
grant execute on function public.billboard_booked_dates() to anon, authenticated;

-- The private bucket for designs: pictures only, up to 2 MB each.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('billboard-designs', 'billboard-designs', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
   set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Businesses upload only into their own folder (named by their user id), and
-- can't replace a file once it's uploaded. They see their own files; admins
-- see all; everyone sees approved designs.
drop policy if exists "billboard designs: upload own" on storage.objects;
create policy "billboard designs: upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'billboard-designs' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "billboard designs: read" on storage.objects;
create policy "billboard designs: read" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'billboard-designs'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
      or private.is_approved_design(name)
    )
  );
-- Owners delete their files only when no waiting or approved request uses
-- them; admins can delete any.
drop policy if exists "billboard designs: delete" on storage.objects;
create policy "billboard designs: delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'billboard-designs'
    and (
      ((storage.foldername(name))[1] = (select auth.uid())::text and not private.design_in_use(name))
      or (select private.is_admin())
    )
  );
