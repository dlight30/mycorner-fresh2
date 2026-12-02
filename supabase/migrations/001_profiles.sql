create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  username text not null check (
    username ~ '^[a-z0-9_]{3,20}$'
    and username not in ('admin','api','login','signup','hq','onboarding','settings','app','www','support')),
  account_type text not null check (account_type in ('portfolio','business')),
  category text not null check (char_length(btrim(category)) between 2 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_username_lower_key on public.profiles (lower(username));

create function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
-- Usernames become public page addresses, so profiles are readable (needed for availability checks).
create policy "profiles readable" on public.profiles for select to anon, authenticated using (true);
create policy "insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = user_id);
create policy "update own profile" on public.profiles for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own profile" on public.profiles for delete to authenticated using (auth.uid() = user_id);
