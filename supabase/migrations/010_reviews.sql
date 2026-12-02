-- 010_reviews.sql: ratings and testimonials about My Corner itself.
-- Rules enforced in the database (not just the UI):
--   * one review per user (unique user_id)
--   * only people who have really used My Corner can write one (review_eligible)
--   * every new or edited review waits for admin approval; a hidden review stays hidden even if its author edits it
--   * nothing is seeded: the public site shows only approved reviews written by real users

create table public.app_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(btrim(body)) between 10 and 500),
  show_name boolean not null default false,
  show_profession boolean not null default false,
  show_website boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index app_reviews_status_created on public.app_reviews (status, created_at desc);
create trigger app_reviews_updated before update on public.app_reviews for each row execute function public.set_updated_at();

-- "Actually used My Corner": has a profile AND has built something (a project or item) or published a page.
create function public.review_eligible(uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where user_id = uid) and (
    exists (select 1 from portfolio_projects where user_id = uid)
    or exists (select 1 from business_items where user_id = uid)
    or exists (select 1 from portfolio_profiles where user_id = uid and published)
    or exists (select 1 from business_profiles where user_id = uid and published));
$$;
revoke execute on function public.review_eligible(uuid) from public, anon;
grant execute on function public.review_eligible(uuid) to authenticated;

-- Moderation guard. Service role (auth.uid() null) and admins moderating SOMEONE ELSE'S review pass through untouched.
create function public.app_reviews_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'UPDATE' and public.is_admin() and old.user_id is distinct from auth.uid() then
    new.user_id := old.user_id; new.rating := old.rating; new.body := old.body;   -- admins moderate, they never rewrite a user's words
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending';
  else
    new.user_id := old.user_id;
    if old.status = 'hidden' then new.status := 'hidden';
    elsif new.rating is distinct from old.rating or new.body is distinct from old.body
       or new.show_name is distinct from old.show_name or new.show_profession is distinct from old.show_profession
       or new.show_website is distinct from old.show_website then new.status := 'pending';
    else new.status := old.status; end if;
  end if;
  return new;
end $$;
create trigger app_reviews_guard_t before insert or update on public.app_reviews for each row execute function public.app_reviews_guard();

alter table public.app_reviews enable row level security;
create policy "read own or admin" on public.app_reviews for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "write own if eligible" on public.app_reviews for insert to authenticated with check (user_id = auth.uid() and public.review_eligible(auth.uid()));
create policy "edit own" on public.app_reviews for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin moderates" on public.app_reviews for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "delete own or admin" on public.app_reviews for delete to authenticated using (user_id = auth.uid() or public.is_admin());

-- Public reads go through these two functions, which expose ONLY approved reviews and ONLY what the author chose to show.
create function public.public_reviews(p_limit int default 24) returns table (id uuid, rating smallint, body text, display_name text, profession text, website_username text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.rating, r.body,
    case when r.show_name then pr.full_name else null end,
    case when r.show_profession then pr.category else null end,
    case when r.show_website then (case when exists (select 1 from portfolio_profiles p where p.user_id = r.user_id and p.published) then pr.portfolio_username
                                        when exists (select 1 from business_profiles b where b.user_id = r.user_id and b.published) then pr.business_username end) end,
    r.created_at
  from app_reviews r join profiles pr on pr.user_id = r.user_id
  where r.status = 'approved' order by r.created_at desc limit greatest(1, least(p_limit, 100));
$$;
create function public.review_stats() returns table (average numeric, total int)
language sql stable security definer set search_path = public as $$
  select coalesce(round(avg(rating)::numeric, 1), 0), count(*)::int from app_reviews where status = 'approved';
$$;
grant execute on function public.public_reviews(int), public.review_stats() to anon, authenticated;
