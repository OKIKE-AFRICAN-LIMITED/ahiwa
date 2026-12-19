-- Lantern Street and Palm Lane.
-- 1. Two new approved sections, each with its street: Lantern Street runs
--    from Fountain Corner round to the gate; Palm Lane winds off the hall's
--    west side down to Baobab Garden.
-- 2. Their stalls, all free basic stalls, bookable like the others:
--    D1-L .. D6-R on Lantern Street, C1-L .. C5-R on Palm Lane.
--    Positions match src/data/market.js; rotation_y turns each stall to face
--    its street.
-- 3. Two more billboard spots: one on Lantern Street, one in Baobab Garden.

insert into public.sections (id, hall_id, name, status, sort_order, review_note, reviewed_at) values
  ('lantern-street', 'main-hall', 'Lantern Street', 'approved', 7, 'Added with the new street', now()),
  ('palm-lane', 'main-hall', 'Palm Lane', 'approved', 8, 'Added with the new street', now())
on conflict (id) do nothing;

insert into public.streets (id, section_id, default_name, monthly_price, is_nameable) values
  ('lantern-street', 'lantern-street', 'Lantern Street', 0, true),
  ('palm-lane', 'palm-lane', 'Palm Lane', 0, true)
on conflict (id) do nothing;

insert into public.stalls (id, hall_id, section_id, is_entrance, side, x, z, rotation_y, tier, monthly_price, is_bookable) values
  ('D1-L', 'main-hall', 'lantern-street', false, 'left', 49, -10, 1.5707963, 'basic', 0, true),
  ('D1-R', 'main-hall', 'lantern-street', false, 'right', 63, -10, -1.5707963, 'basic', 0, true),
  ('D2-L', 'main-hall', 'lantern-street', false, 'left', 49, -2, 1.5707963, 'basic', 0, true),
  ('D2-R', 'main-hall', 'lantern-street', false, 'right', 63, -2, -1.5707963, 'basic', 0, true),
  ('D3-L', 'main-hall', 'lantern-street', false, 'left', 49, 6, 1.5707963, 'basic', 0, true),
  ('D3-R', 'main-hall', 'lantern-street', false, 'right', 63, 6, -1.5707963, 'basic', 0, true),
  ('D4-L', 'main-hall', 'lantern-street', false, 'left', 38, 13, 0.0000000, 'basic', 0, true),
  ('D4-R', 'main-hall', 'lantern-street', false, 'right', 38, 27, 3.1415927, 'basic', 0, true),
  ('D5-L', 'main-hall', 'lantern-street', false, 'left', 30, 13, 0.0000000, 'basic', 0, true),
  ('D5-R', 'main-hall', 'lantern-street', false, 'right', 30, 27, 3.1415927, 'basic', 0, true),
  ('D6-L', 'main-hall', 'lantern-street', false, 'left', 22, 13, 0.0000000, 'basic', 0, true),
  ('D6-R', 'main-hall', 'lantern-street', false, 'right', 22, 27, 3.1415927, 'basic', 0, true),
  ('C1-L', 'main-hall', 'palm-lane', false, 'left', -20, -9, 0.0000000, 'basic', 0, true),
  ('C1-R', 'main-hall', 'palm-lane', false, 'right', -20, 5, 3.1415927, 'basic', 0, true),
  ('C2-L', 'main-hall', 'palm-lane', false, 'left', -28, -9, 0.0000000, 'basic', 0, true),
  ('C2-R', 'main-hall', 'palm-lane', false, 'right', -28, 5, 3.1415927, 'basic', 0, true),
  ('C3-L', 'main-hall', 'palm-lane', false, 'left', -57, -16, 1.5707963, 'basic', 0, true),
  ('C3-R', 'main-hall', 'palm-lane', false, 'right', -43, -16, -1.5707963, 'basic', 0, true),
  ('C4-L', 'main-hall', 'palm-lane', false, 'left', -57, -24, 1.5707963, 'basic', 0, true),
  ('C4-R', 'main-hall', 'palm-lane', false, 'right', -43, -24, -1.5707963, 'basic', 0, true),
  ('C5-L', 'main-hall', 'palm-lane', false, 'left', -57, -32, 1.5707963, 'basic', 0, true),
  ('C5-R', 'main-hall', 'palm-lane', false, 'right', -43, -32, -1.5707963, 'basic', 0, true)
on conflict (id) do nothing;

insert into public.billboards (id, headline, body, cta, link, color, sort_order) values
  ('lantern-north', 'Lantern Street', 'Walk the loop: more stalls round every corner.', 'Free stalls while Ahiwa launches', null, '#9a3412', 6),
  ('palm-garden', 'Baobab Garden', 'Rest in the shade. Palm Lane stalls are free to book.', 'Book one from “Sell here”', null, '#0f766e', 7)
on conflict (id) do nothing;
