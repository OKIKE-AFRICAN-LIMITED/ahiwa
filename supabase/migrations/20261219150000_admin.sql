-- Admin page: lets admins (profiles.role = 'admin') see and look after the
-- whole market from the site. Everyone else keeps exactly the access they had.

-- Admins see every shop, hidden and suspended ones too, and can hide,
-- suspend or reopen a shop (the column grants already limit what changes).
drop policy if exists "shops: admin read" on public.shops;
create policy "shops: admin read" on public.shops
  for select to authenticated using (public.is_admin());
drop policy if exists "shops: admin update" on public.shops;
create policy "shops: admin update" on public.shops
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Admins see every stall booking.
drop policy if exists "bookings: admin read" on public.stall_bookings;
create policy "bookings: admin read" on public.stall_bookings
  for select to authenticated using (public.is_admin());

-- Admins read the waitlist; nobody else can.
grant select on public.waitlist to authenticated;
drop policy if exists "waitlist: admin read" on public.waitlist;
create policy "waitlist: admin read" on public.waitlist
  for select to authenticated using (public.is_admin());

-- Everyone with an account, with their sign-in email, for admins only.
create or replace function public.admin_people()
returns table (
  id uuid,
  email text,
  display_name text,
  phone text,
  role text,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin can see this';
  end if;
  return query
    select p.id, u.email::text, p.display_name, p.phone, p.role, p.created_at, u.last_sign_in_at
      from public.profiles p
      left join auth.users u on u.id = p.id
     order by p.created_at desc;
end;
$$;

revoke execute on function public.admin_people() from public, anon;
grant execute on function public.admin_people() to authenticated, service_role;
