-- Plans: configurable limits (free = 8 uploaded images). Add paid plans later by inserting rows.
create table public.plans (id text primary key, image_limit int not null check (image_limit >= 0));
insert into public.plans values ('free', 8);
alter table public.plans enable row level security;
create policy "plans readable" on public.plans for select using (true);

create table public.portfolio_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 2 and 80),
  title text not null check (char_length(btrim(title)) between 2 and 80),
  bio text not null default '' check (char_length(bio) <= 1000),
  category text not null check (char_length(btrim(category)) between 2 and 60),
  location text check (char_length(location) <= 80),
  avatar_path text,
  contact_email text not null check (contact_email ~ '^\S+@\S+\.\S+$'),
  phone text check (char_length(phone) <= 30),
  website text check (website is null or website ~* '^https?://'),
  socials jsonb not null default '{}',
  show_contact boolean not null default true,
  template text not null default 'gallery' check (template in ('gallery','showcase','editorial')),
  published boolean not null default false,
  plan text not null default 'free' references public.plans(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Users can never change their own plan (service role / SQL editor has auth.uid() = null).
create function public.lock_plan() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then new.plan := 'free';
    elsif new.plan is distinct from old.plan then raise exception 'plan cannot be changed'; end if;
  end if;
  return new;
end $$;
create trigger portfolio_profiles_lock_plan before insert or update on public.portfolio_profiles for each row execute function public.lock_plan();
create trigger portfolio_profiles_updated before update on public.portfolio_profiles for each row execute function public.set_updated_at();

create table public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.portfolio_profiles(user_id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 120),
  description text not null default '' check (char_length(description) <= 3000),
  category text check (char_length(category) <= 60),
  role text check (char_length(role) <= 80),
  project_date date,
  tags text[] not null default '{}' check (cardinality(tags) <= 12),
  featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index portfolio_projects_user_sort on public.portfolio_projects (user_id, sort_order);
create trigger portfolio_projects_updated before update on public.portfolio_projects for each row execute function public.set_updated_at();

create table public.portfolio_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.portfolio_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null unique check (path like user_id::text || '/%'),
  is_cover boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index portfolio_media_project on public.portfolio_media (project_id);
create index portfolio_media_user on public.portfolio_media (user_id);

create table public.portfolio_external_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.portfolio_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 60),
  url text not null check (url ~* '^https?://' and char_length(url) <= 500),
  kind text not null default 'other',
  created_at timestamptz not null default now()
);
create index portfolio_links_project on public.portfolio_external_links (project_id);

create table public.portfolio_enquiries (
  id uuid primary key default gen_random_uuid(),
  portfolio_user_id uuid not null references public.portfolio_profiles(user_id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  email text not null check (email ~ '^\S+@\S+\.\S+$'),
  message text not null check (char_length(btrim(message)) between 5 and 2000),
  created_at timestamptz not null default now()
);
create index portfolio_enquiries_owner on public.portfolio_enquiries (portfolio_user_id, created_at desc);

-- Helpers (security definer so policies can read private rows safely)
create function public.is_published(uid uuid) returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from portfolio_profiles where user_id = uid and published) $$;
create function public.upload_limit(uid uuid) returns int language sql stable security definer set search_path = public
as $$ select coalesce((select p.image_limit from plans p join portfolio_profiles pp on pp.plan = p.id where pp.user_id = uid), 0) $$;
grant execute on function public.is_published(uuid), public.upload_limit(uuid) to anon, authenticated;

-- Server-side 8-image limit (row level). Advisory lock stops parallel-request bypass.
create function public.enforce_media_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if (select count(*) from portfolio_media where user_id = new.user_id) >= upload_limit(new.user_id) then
    raise exception 'IMAGE_LIMIT_REACHED';
  end if;
  return new;
end $$;
create trigger portfolio_media_limit before insert on public.portfolio_media for each row execute function public.enforce_media_limit();

-- Row Level Security
alter table public.portfolio_profiles enable row level security;
alter table public.portfolio_projects enable row level security;
alter table public.portfolio_media enable row level security;
alter table public.portfolio_external_links enable row level security;
alter table public.portfolio_enquiries enable row level security;

create policy "own portfolio" on public.portfolio_profiles for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own projects" on public.portfolio_projects for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "public projects" on public.portfolio_projects for select to anon, authenticated using (public.is_published(user_id));

create policy "own media" on public.portfolio_media for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from public.portfolio_projects p where p.id = project_id and p.user_id = auth.uid()));
create policy "public media" on public.portfolio_media for select to anon, authenticated using (public.is_published(user_id));

create policy "own links" on public.portfolio_external_links for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from public.portfolio_projects p where p.id = project_id and p.user_id = auth.uid()));
create policy "public links" on public.portfolio_external_links for select to anon, authenticated using (public.is_published(user_id));

create policy "visitors send enquiries" on public.portfolio_enquiries for insert to anon, authenticated with check (public.is_published(portfolio_user_id));
create policy "owner reads enquiries" on public.portfolio_enquiries for select to authenticated using (auth.uid() = portfolio_user_id);
create policy "owner deletes enquiries" on public.portfolio_enquiries for delete to authenticated using (auth.uid() = portfolio_user_id);

-- Public view: published portfolios only; contact details hidden unless owner enabled them.
-- The raw table has no anonymous access, so private columns never leak.
create view public.public_portfolios as
select pp.user_id, pr.username, pp.display_name, pp.title, pp.bio, pp.category, pp.location, pp.avatar_path,
  case when pp.show_contact then pp.contact_email end as contact_email,
  case when pp.show_contact then pp.phone end as phone,
  pp.website, pp.socials, pp.template
from public.portfolio_profiles pp join public.profiles pr on pr.user_id = pp.user_id
where pp.published;
grant select on public.public_portfolios to anon, authenticated;

-- Storage: project images (limit enforced here too) and avatars (not counted).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('portfolio', 'portfolio', true, 4194304, array['image/jpeg','image/png','image/webp']),
  ('portfolio-avatars', 'portfolio-avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "upload own project images within limit" on storage.objects for insert to authenticated
with check (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text
  and (select count(*) from storage.objects o where o.bucket_id = 'portfolio' and o.name like auth.uid()::text || '/%') < public.upload_limit(auth.uid()));
create policy "delete own project images" on storage.objects for delete to authenticated
using (bucket_id = 'portfolio' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "manage own avatar" on storage.objects for all to authenticated
using (bucket_id = 'portfolio-avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'portfolio-avatars' and (storage.foldername(name))[1] = auth.uid()::text);
