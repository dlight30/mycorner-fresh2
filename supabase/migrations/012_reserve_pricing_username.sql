-- 012: reserve the "pricing" address.
-- /pricing is a real page, so a person who registered the username "pricing" would get a public page nobody could ever open
-- (the static page wins over /[username]). 009 already blocks it for second usernames; this closes the same gap for first usernames.
-- Same rule as 004 plus 'pricing'. NOT VALID keeps every existing row untouched; only new or changed usernames are checked.
-- Before running, you can see whether anyone already holds it:  select user_id, username from public.profiles where lower(username) = 'pricing';
alter table public.profiles drop constraint profiles_username_valid;
alter table public.profiles add constraint profiles_username_valid check (username ~ '^[a-z0-9_]{3,20}$'
  and username not in ('admin','api','login','signup','hq','onboarding','settings','app','www','support','order','pricing')) not valid;
