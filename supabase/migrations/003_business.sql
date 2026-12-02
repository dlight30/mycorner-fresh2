-- Plan limits live in the existing plans table. Add paid plans later by inserting rows (e.g. business_pro).
alter table public.plans add column item_limit int not null default 0 check (item_limit >= 0),
  add column images_per_item int not null default 0 check (images_per_item >= 0);
insert into public.plans (id, image_limit, item_limit, images_per_item) values ('business_free', 0, 5, 3);

create table public.business_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  category text not null check (category in ('Food and restaurants','Fashion and clothing','Beauty and cosmetics','Electronics','Retail and general shopping','Digital products','Events and entertainment','Home and lifestyle','Professional services','Other')),
  description text not null default '' check (char_length(description) <= 1500),
  logo_path text, cover_path text,
  location text check (char_length(location) <= 120),
  contact_email text not null check (contact_email ~ '^\S+@\S+\.\S+$'),
  phone text check (char_length(phone) <= 30),
  whatsapp text check (whatsapp ~ '^[0-9]{8,15}$'),
  socials jsonb not null default '{}',
  opening_hours text check (char_length(opening_hours) <= 600),
  currency text not null default 'NGN' check (currency in ('NGN','USD','GBP','EUR','GHS','KES','ZAR')),
  show_contact boolean not null default true,
  published boolean not null default false,
  plan text not null default 'business_free' references public.plans(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create function public.lock_business_plan() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then new.plan := 'business_free';
    elsif new.plan is distinct from old.plan then raise exception 'plan cannot be changed'; end if;
  end if; return new;
end $$;
create trigger business_profiles_lock before insert or update on public.business_profiles for each row execute function public.lock_business_plan();
create trigger business_profiles_updated before update on public.business_profiles for each row execute function public.set_updated_at();

create table public.business_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.business_profiles(user_id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  sort_order int not null default 0, created_at timestamptz not null default now()
);
create unique index business_categories_name on public.business_categories (user_id, lower(name));

create table public.business_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.business_profiles(user_id) on delete cascade,
  category_id uuid references public.business_categories(id) on delete set null,
  kind text not null default 'product' check (kind in ('product','food','service')),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  price numeric(12,2) check (price >= 0),
  unit_note text check (char_length(unit_note) <= 80),
  stock int check (stock >= 0),
  available boolean not null default true,
  featured boolean not null default false,
  contact_mode text not null default 'whatsapp' check (contact_mode in ('whatsapp','email','phone')),
  sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (kind = 'service' or price is not null)
);
create index business_items_user_sort on public.business_items (user_id, sort_order);
create index business_items_category on public.business_items (category_id);
create trigger business_items_updated before update on public.business_items for each row execute function public.set_updated_at();

create table public.business_item_images (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.business_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null unique check (path like user_id::text || '/%'),
  sort_order int not null default 0, created_at timestamptz not null default now()
);
create index business_item_images_item on public.business_item_images (item_id);
create table public.business_item_variants (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.business_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  group_name text not null check (char_length(btrim(group_name)) between 1 and 30),
  label text not null check (char_length(btrim(label)) between 1 and 40),
  price_delta numeric(12,2) not null default 0,
  sort_order int not null default 0, created_at timestamptz not null default now()
);
create index business_item_variants_item on public.business_item_variants (item_id);
create table public.business_item_addons (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.business_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  price numeric(12,2) not null default 0 check (price >= 0),
  sort_order int not null default 0, created_at timestamptz not null default now()
);
create index business_item_addons_item on public.business_item_addons (item_id);

create function public.is_business_published(uid uuid) returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from business_profiles where user_id = uid and published) $$;
create function public.business_plan_value(uid uuid, col text) returns int language sql stable security definer set search_path = public
as $$ select coalesce((select case col when 'item_limit' then p.item_limit else p.images_per_item end from plans p join business_profiles b on b.plan = p.id where b.user_id = uid), 0) $$;
grant execute on function public.is_business_published(uuid), public.business_plan_value(uuid, text) to anon, authenticated;

-- Server-side plan limits (locks stop parallel-request bypass)
create function public.enforce_item_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('items' || new.user_id::text));
  if (select count(*) from business_items where user_id = new.user_id) >= business_plan_value(new.user_id, 'item_limit') then raise exception 'ITEM_LIMIT_REACHED'; end if;
  return new;
end $$;
create trigger business_items_limit before insert on public.business_items for each row execute function public.enforce_item_limit();
create function public.enforce_item_image_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('imgs' || new.item_id::text));
  if (select count(*) from business_item_images where item_id = new.item_id) >= business_plan_value(new.user_id, 'images_per_item') then raise exception 'IMAGE_LIMIT_REACHED'; end if;
  return new;
end $$;
create trigger business_item_images_limit before insert on public.business_item_images for each row execute function public.enforce_item_image_limit();

alter table public.business_profiles enable row level security;
alter table public.business_categories enable row level security;
alter table public.business_items enable row level security;
alter table public.business_item_images enable row level security;
alter table public.business_item_variants enable row level security;
alter table public.business_item_addons enable row level security;

create policy "own business" on public.business_profiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own categories" on public.business_categories for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "public categories" on public.business_categories for select to anon, authenticated using (public.is_business_published(user_id));
create policy "own items" on public.business_items for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id and (category_id is null or exists (select 1 from public.business_categories c where c.id = category_id and c.user_id = auth.uid())));
create policy "public items" on public.business_items for select to anon, authenticated using (public.is_business_published(user_id));
do $$ declare t text; begin
  foreach t in array array['business_item_images','business_item_variants','business_item_addons'] loop
    execute format('create policy "own %1$s" on public.%1$s for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id and exists (select 1 from public.business_items i where i.id = item_id and i.user_id = auth.uid()))', t);
    execute format('create policy "public %1$s" on public.%1$s for select to anon, authenticated using (public.is_business_published(user_id))', t);
  end loop; end $$;

-- Public view: published businesses only; email/phone hidden unless the owner allows it. Raw table has no anonymous access.
create view public.public_businesses as
select b.user_id, pr.username, b.name, b.category, b.description, b.logo_path, b.cover_path, b.location,
  case when b.show_contact then b.contact_email end as contact_email,
  case when b.show_contact then b.phone end as phone,
  b.whatsapp, b.socials, b.opening_hours, b.currency
from public.business_profiles b join public.profiles pr on pr.user_id = b.user_id where b.published;
grant select on public.public_businesses to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('business', 'business', true, 4194304, array['image/jpeg','image/png','image/webp']),
  ('business-brand', 'business-brand', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "upload own item images within cap" on storage.objects for insert to authenticated
with check (bucket_id = 'business' and (storage.foldername(name))[1] = auth.uid()::text
  and (select count(*) from storage.objects o where o.bucket_id = 'business' and o.name like auth.uid()::text || '/%')
      < public.business_plan_value(auth.uid(), 'item_limit') * public.business_plan_value(auth.uid(), 'images_per_item'));
create policy "delete own item images" on storage.objects for delete to authenticated
using (bucket_id = 'business' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "manage own brand images" on storage.objects for all to authenticated
using (bucket_id = 'business-brand' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'business-brand' and (storage.foldername(name))[1] = auth.uid()::text);
