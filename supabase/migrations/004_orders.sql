-- Reserve 'order' (public route /order/[ref]) so no user can claim it as a username.
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.profiles'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%username%~%' loop
    execute format('alter table public.profiles drop constraint %I', c);
  end loop; end $$;
alter table public.profiles add constraint profiles_username_valid check (username ~ '^[a-z0-9_]{3,20}$'
  and username not in ('admin','api','login','signup','hq','onboarding','settings','app','www','support','order')) not valid;

-- Platform commission is configuration, never code. 0 = no platform fee until you set it per plan.
alter table public.plans add column transaction_fee_bps int not null default 0 check (transaction_fee_bps between 0 and 10000);
alter table public.business_item_variants add column stock int check (stock >= 0);

create table public.business_delivery_settings (
  user_id uuid primary key references public.business_profiles(user_id) on delete cascade,
  orders_enabled boolean not null default false,
  delivery_enabled boolean not null default false,
  collection_enabled boolean not null default true,
  delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  delivery_instructions text check (char_length(delivery_instructions) <= 500),
  collection_instructions text check (char_length(collection_instructions) <= 500),
  allow_cash boolean not null default false,
  allow_transfer boolean not null default false,
  bank_instructions text check (char_length(bank_instructions) <= 800),
  allow_online boolean not null default false,
  paystack_subaccount_code text check (paystack_subaccount_code ~ '^ACCT_[A-Za-z0-9]+$'),
  track_stock boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (not orders_enabled or ((delivery_enabled or collection_enabled) and (allow_cash or allow_transfer or allow_online))),
  check (not allow_transfer or coalesce(btrim(bank_instructions), '') <> '')
);
-- Sellers cannot set their own Paystack subaccount; only the platform (service role / SQL editor) can.
create function public.lock_subaccount() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then new.paystack_subaccount_code := null; else new.paystack_subaccount_code := old.paystack_subaccount_code; end if;
  end if; return new;
end $$;
create trigger delivery_settings_lock before insert or update on public.business_delivery_settings for each row execute function public.lock_subaccount();
create trigger delivery_settings_updated before update on public.business_delivery_settings for each row execute function public.set_updated_at();

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.business_profiles(user_id) on delete cascade,
  ref text not null unique,
  idempotency_key uuid not null,
  status text not null default 'new' check (status in ('new','confirmed','preparing','ready','out_for_delivery','completed','cancelled')),
  customer_name text not null, customer_phone text not null, phone_digits text not null, customer_email text,
  fulfilment text not null check (fulfilment in ('delivery','collection')),
  delivery_address text, instructions text,
  subtotal numeric(12,2) not null check (subtotal >= 0), delivery_fee numeric(12,2) not null default 0 check (delivery_fee >= 0),
  total numeric(12,2) not null check (total >= 0), currency text not null,
  payment_method text not null check (payment_method in ('cash','transfer','paystack')),
  payment_status text not null check (payment_status in ('awaiting_payment','awaiting_confirmation','paid','failed','cancelled')),
  lookup_hash text not null,
  stock_deducted boolean not null default false, stock_restored boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (business_id, idempotency_key),
  check (fulfilment = 'collection' or delivery_address is not null)
);
create index orders_business_created on public.orders (business_id, created_at desc);
create index orders_business_status on public.orders (business_id, status);
create trigger orders_updated before update on public.orders for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  item_id uuid references public.business_items(id) on delete set null,
  name text not null, kind text not null,
  quantity int not null check (quantity between 1 and 99),
  unit_price numeric(12,2) not null check (unit_price >= 0), line_total numeric(12,2) not null check (line_total >= 0),
  variants jsonb not null default '[]', addons jsonb not null default '[]'
);
create index order_items_order on public.order_items (order_id);
create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text, to_status text not null, changed_by uuid, note text,
  created_at timestamptz not null default now()
);
create index order_status_history_order on public.order_status_history (order_id, created_at);
create table public.payment_records (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method text not null, status text not null, amount numeric(12,2) not null, currency text not null,
  provider_reference text unique, provider_payload jsonb, confirmed_by uuid, confirmed_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index payment_records_order on public.payment_records (order_id);
create trigger payment_records_updated before update on public.payment_records for each row execute function public.set_updated_at();
create table public.webhook_events (
  id uuid primary key default gen_random_uuid(), provider text not null, event_id text not null, payload jsonb,
  created_at timestamptz not null default now(), unique (provider, event_id)
);

alter table public.business_delivery_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payment_records enable row level security;
alter table public.webhook_events enable row level security;
create policy "own settings" on public.business_delivery_settings for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner reads orders" on public.orders for select to authenticated using (auth.uid() = business_id);
create policy "owner reads order items" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.business_id = auth.uid()));
create policy "owner reads history" on public.order_status_history for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.business_id = auth.uid()));
create policy "owner reads payments" on public.payment_records for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id and o.business_id = auth.uid()));
-- No insert/update/delete policies on orders, items, history or payments: all writes go through the functions below.
-- webhook_events has no policies: only the service role can touch it.

create view public.public_order_settings as
select s.user_id, s.orders_enabled, s.delivery_enabled, s.collection_enabled, s.delivery_fee, s.delivery_instructions, s.collection_instructions, s.allow_cash, s.allow_transfer, s.allow_online
from public.business_delivery_settings s join public.business_profiles b on b.user_id = s.user_id where b.published;
grant select on public.public_order_settings to anon, authenticated;

-- Place (or quote) an order. Everything is priced and validated from database rows; the client only sends ids and quantities.
create function public.place_order(p_username text, p_key uuid, p_customer jsonb, p_fulfilment text, p_method text, p_lines jsonb, p_commit boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  b record; s record; it record; var record; l record; v_ex record;
  v_name text; v_phone text; v_digits text; v_email text; v_addr text; v_notes text;
  v_qty int; v_ids uuid[]; v_aids uuid[]; gcnt int; v_unit numeric; v_vjson jsonb; v_ajson jsonb;
  v_sub numeric := 0; v_fee numeric := 0; v_total numeric; v_lines jsonb := '[]'; v_order uuid; v_ref text; v_tok text; v_pstatus text;
begin
  select bp.user_id, bp.name, bp.currency into b from business_profiles bp join profiles pr on pr.user_id = bp.user_id
    where pr.username = lower(btrim(p_username)) and bp.published;
  if not found then raise exception 'ORDER: This business is not accepting orders.'; end if;
  select * into s from business_delivery_settings where user_id = b.user_id;
  if not found or not s.orders_enabled then raise exception 'ORDER: This business is not accepting orders right now.'; end if;
  if p_fulfilment not in ('delivery','collection') or (p_fulfilment = 'delivery' and not s.delivery_enabled) or (p_fulfilment = 'collection' and not s.collection_enabled) then
    raise exception 'ORDER: That delivery option is not available.'; end if;
  if not ((p_method = 'cash' and s.allow_cash) or (p_method = 'transfer' and s.allow_transfer) or (p_method = 'paystack' and s.allow_online and b.currency = 'NGN')) then
    raise exception 'ORDER: That payment method is not available.'; end if;
  if p_commit then
    perform pg_advisory_xact_lock(hashtext(p_key::text));
    select id, ref into v_ex from orders where business_id = b.user_id and idempotency_key = p_key;
    if found then return jsonb_build_object('ref', v_ex.ref, 'duplicate', true); end if;
  end if;
  v_name := btrim(coalesce(p_customer->>'name','')); v_phone := btrim(coalesce(p_customer->>'phone',''));
  v_digits := regexp_replace(v_phone, '\D', '', 'g'); v_email := nullif(btrim(coalesce(p_customer->>'email','')), '');
  v_addr := nullif(btrim(coalesce(p_customer->>'address','')), ''); v_notes := nullif(btrim(coalesce(p_customer->>'instructions','')), '');
  if char_length(v_name) not between 2 and 80 then raise exception 'ORDER: Enter your full name.'; end if;
  if char_length(v_digits) not between 7 and 15 then raise exception 'ORDER: Enter a valid phone number.'; end if;
  if v_email is not null and v_email !~ '^\S+@\S+\.\S+$' then raise exception 'ORDER: Enter a valid email address.'; end if;
  if p_fulfilment = 'delivery' and (v_addr is null or char_length(v_addr) < 5) then raise exception 'ORDER: Enter your delivery address.'; end if;
  if p_fulfilment = 'collection' then v_addr := null; end if;
  if coalesce(char_length(v_addr), 0) > 300 or coalesce(char_length(v_notes), 0) > 500 then raise exception 'ORDER: Address or instructions are too long.'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) not between 1 and 30 then raise exception 'ORDER: Your cart is empty.'; end if;

  for l in select (e->>'item_id')::uuid as item_id, (e->>'qty')::int as qty, e->'variant_ids' as vids, e->'addon_ids' as aids
           from jsonb_array_elements(p_lines) e order by 1 loop
    v_qty := l.qty;
    if v_qty is null or v_qty < 1 or v_qty > 99 then raise exception 'ORDER: Invalid quantity.'; end if;
    select * into it from business_items where id = l.item_id and user_id = b.user_id for update;
    if not found then raise exception 'ORDER: An item in your cart is no longer available.'; end if;
    if it.kind = 'service' or it.price is null then raise exception 'ORDER: % cannot be ordered online.', it.name; end if;
    if not it.available then raise exception 'ORDER: % is unavailable.', it.name; end if;
    select coalesce(array_agg(x::uuid), '{}') into v_ids from jsonb_array_elements_text(coalesce(l.vids, '[]'::jsonb)) x;
    if (select count(distinct x) from unnest(v_ids) x) <> cardinality(v_ids)
       or (select count(*) from business_item_variants where item_id = it.id and id = any(v_ids)) <> cardinality(v_ids) then
      raise exception 'ORDER: Invalid option selected for %.', it.name; end if;
    select count(distinct group_name) into gcnt from business_item_variants where item_id = it.id;
    if cardinality(v_ids) <> gcnt or (select count(distinct group_name) from business_item_variants where id = any(v_ids)) <> gcnt then
      raise exception 'ORDER: Choose all options for %.', it.name; end if;
    v_unit := it.price; v_vjson := '[]'::jsonb;
    for var in select * from business_item_variants where id = any(v_ids) order by id for update loop
      v_unit := v_unit + var.price_delta;
      v_vjson := v_vjson || jsonb_build_array(jsonb_build_object('id', var.id, 'group', var.group_name, 'label', var.label, 'delta', var.price_delta));
      if s.track_stock and var.stock is not null then
        if var.stock < v_qty then raise exception 'ORDER: Not enough stock for % (%).', it.name, var.label; end if;
        if p_commit then update business_item_variants set stock = stock - v_qty where id = var.id; end if;
      end if;
    end loop;
    if s.track_stock and it.stock is not null then
      if it.stock = 0 then raise exception 'ORDER: % is sold out.', it.name; end if;
      if it.stock < v_qty then raise exception 'ORDER: Only % left of %.', it.stock, it.name; end if;
      if p_commit then update business_items set stock = stock - v_qty where id = it.id; end if;
    end if;
    select coalesce(array_agg(x::uuid), '{}') into v_aids from jsonb_array_elements_text(coalesce(l.aids, '[]'::jsonb)) x;
    if (select count(distinct x) from unnest(v_aids) x) <> cardinality(v_aids)
       or (select count(*) from business_item_addons where item_id = it.id and id = any(v_aids)) <> cardinality(v_aids) then
      raise exception 'ORDER: Invalid add-on selected for %.', it.name; end if;
    v_ajson := coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'price', a.price) order by a.sort_order) from business_item_addons a where a.id = any(v_aids)), '[]'::jsonb);
    v_unit := v_unit + coalesce((select sum(price) from business_item_addons where id = any(v_aids)), 0);
    if v_unit < 0 then raise exception 'ORDER: Invalid price for %.', it.name; end if;
    v_sub := v_sub + v_unit * v_qty;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object('item_id', it.id, 'name', it.name, 'kind', it.kind, 'qty', v_qty, 'unit_price', v_unit, 'line_total', v_unit * v_qty, 'variants', v_vjson, 'addons', v_ajson));
  end loop;
  if p_fulfilment = 'delivery' then v_fee := s.delivery_fee; end if;
  v_total := v_sub + v_fee;
  if not p_commit then
    return jsonb_build_object('lines', v_lines, 'subtotal', v_sub, 'delivery_fee', v_fee, 'total', v_total, 'currency', b.currency);
  end if;
  loop v_ref := 'MC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)); exit when not exists (select 1 from orders where ref = v_ref); end loop;
  v_tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  v_pstatus := case p_method when 'transfer' then 'awaiting_confirmation' else 'awaiting_payment' end;
  insert into orders (business_id, ref, idempotency_key, customer_name, customer_phone, phone_digits, customer_email, fulfilment, delivery_address, instructions,
      subtotal, delivery_fee, total, currency, payment_method, payment_status, lookup_hash, stock_deducted)
  values (b.user_id, v_ref, p_key, v_name, v_phone, v_digits, v_email, p_fulfilment, v_addr, v_notes,
      v_sub, v_fee, v_total, b.currency, p_method, v_pstatus, encode(sha256(convert_to(v_tok, 'UTF8')), 'hex'), s.track_stock) returning id into v_order;
  insert into order_items (order_id, item_id, name, kind, quantity, unit_price, line_total, variants, addons)
    select v_order, (e->>'item_id')::uuid, e->>'name', e->>'kind', (e->>'qty')::int, (e->>'unit_price')::numeric, (e->>'line_total')::numeric, e->'variants', e->'addons' from jsonb_array_elements(v_lines) e;
  insert into payment_records (order_id, method, status, amount, currency) values (v_order, p_method, v_pstatus, v_total, b.currency);
  insert into order_status_history (order_id, from_status, to_status) values (v_order, null, 'new');
  return jsonb_build_object('ref', v_ref, 'token', v_tok, 'total', v_total, 'duplicate', false);
end $$;

-- Customer lookup: needs the order reference plus either the private link token or the phone number used at checkout.
create function public.get_order(p_ref text, p_secret text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare o record; d text := regexp_replace(coalesce(p_secret, ''), '\D', '', 'g');
begin
  select * into o from orders where ref = upper(btrim(p_ref));
  if not found then return null; end if;
  if not (o.lookup_hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex') or (length(d) >= 10 and right(d, 10) = right(o.phone_digits, 10))) then return null; end if;
  return jsonb_build_object('ref', o.ref, 'status', o.status, 'payment_method', o.payment_method, 'payment_status', o.payment_status, 'fulfilment', o.fulfilment,
    'delivery_address', o.delivery_address, 'instructions', o.instructions, 'customer_name', o.customer_name, 'customer_email', o.customer_email,
    'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee, 'total', o.total, 'currency', o.currency, 'created_at', o.created_at,
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.quantity, 'unit_price', i.unit_price, 'line_total', i.line_total, 'variants', i.variants, 'addons', i.addons)) from order_items i where i.order_id = o.id), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(jsonb_build_object('status', h.to_status, 'at', h.created_at) order by h.created_at) from order_status_history h where h.order_id = o.id), '[]'::jsonb),
    'business', (select jsonb_build_object('name', bp.name, 'whatsapp', bp.whatsapp, 'username', pr.username) from business_profiles bp join profiles pr on pr.user_id = bp.user_id where bp.user_id = o.business_id),
    'bank_instructions', case when o.payment_method = 'transfer' and o.payment_status <> 'paid' then (select bank_instructions from business_delivery_settings where user_id = o.business_id) end,
    'fulfilment_instructions', (select case when o.fulfilment = 'delivery' then delivery_instructions else collection_instructions end from business_delivery_settings where user_id = o.business_id));
end $$;

create function public.update_order_status(p_order uuid, p_to text, p_note text default null) returns void language plpgsql security definer set search_path = public as $$
declare o record; ok boolean;
begin
  select * into o from orders where id = p_order and business_id = auth.uid() for update;
  if not found then raise exception 'ORDER: Order not found.'; end if;
  ok := case o.status
    when 'new' then p_to in ('confirmed','cancelled') when 'confirmed' then p_to in ('preparing','cancelled') when 'preparing' then p_to in ('ready','cancelled')
    when 'ready' then p_to = 'completed' or p_to = 'cancelled' or (p_to = 'out_for_delivery' and o.fulfilment = 'delivery')
    when 'out_for_delivery' then p_to in ('completed','cancelled') else false end;
  if not ok then raise exception 'ORDER: An order that is % cannot move to %.', o.status, p_to; end if;
  if p_to = 'cancelled' then
    if o.stock_deducted and not o.stock_restored then
      update business_items i set stock = i.stock + q.qty from (select item_id, sum(quantity) qty from order_items where order_id = o.id and item_id is not null group by item_id) q where i.id = q.item_id and i.stock is not null;
      update business_item_variants v set stock = v.stock + q.qty from (select (x->>'id')::uuid vid, sum(oi.quantity) qty from order_items oi, jsonb_array_elements(oi.variants) x where oi.order_id = o.id group by 1) q where v.id = q.vid and v.stock is not null;
      update orders set stock_restored = true where id = o.id;
    end if;
    if o.payment_status <> 'paid' then
      update orders set payment_status = 'cancelled' where id = o.id;
      update payment_records set status = 'cancelled' where order_id = o.id and status <> 'paid';
    end if;
  end if;
  update orders set status = p_to where id = o.id;
  insert into order_status_history (order_id, from_status, to_status, changed_by, note) values (o.id, o.status, p_to, auth.uid(), left(p_note, 300));
end $$;

-- Owner confirms cash or bank-transfer money was actually received. Paystack payments can only be settled by server-side verification.
create function public.confirm_manual_payment(p_order uuid) returns void language plpgsql security definer set search_path = public as $$
declare o record;
begin
  select * into o from orders where id = p_order and business_id = auth.uid() for update;
  if not found then raise exception 'ORDER: Order not found.'; end if;
  if o.payment_method not in ('cash','transfer') then raise exception 'ORDER: Online payments are confirmed automatically after verification.'; end if;
  if o.status = 'cancelled' then raise exception 'ORDER: This order is cancelled.'; end if;
  if o.payment_status = 'paid' then return; end if;
  update orders set payment_status = 'paid' where id = o.id;
  update payment_records set status = 'paid', confirmed_by = auth.uid(), confirmed_at = now() where order_id = o.id;
end $$;

create function public.settle_paystack(p_ref text, p_amount_kobo bigint, p_currency text, p_event_id text, p_payload jsonb) returns text language plpgsql security definer set search_path = public as $$
declare pr record; o record; n int;
begin
  insert into webhook_events (provider, event_id, payload) values ('paystack', p_event_id, p_payload) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return 'duplicate'; end if;
  select * into pr from payment_records where provider_reference = p_ref for update;
  if not found then return 'unknown_reference'; end if;
  select * into o from orders where id = pr.order_id for update;
  if pr.status = 'paid' then return 'already_paid'; end if;
  if o.status = 'cancelled' then return 'order_cancelled'; end if;
  if p_amount_kobo <> round(o.total * 100) or upper(p_currency) <> o.currency then
    update payment_records set status = 'failed', provider_payload = p_payload where id = pr.id;
    return 'amount_mismatch';
  end if;
  update payment_records set status = 'paid', provider_payload = p_payload, confirmed_at = now() where id = pr.id;
  update orders set payment_status = 'paid' where id = o.id;
  return 'paid';
end $$;

revoke execute on function public.place_order, public.get_order, public.update_order_status, public.confirm_manual_payment, public.settle_paystack from public, anon, authenticated;
grant execute on function public.place_order, public.get_order to anon, authenticated;
grant execute on function public.update_order_status, public.confirm_manual_payment to authenticated;
grant execute on function public.settle_paystack to service_role;
