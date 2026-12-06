-- 022: Seller payout account save fix (Flutterwave). FORWARD-ONLY, NON-DESTRUCTIVE, safe to run more than once.
--
-- WHY: saving a payout account failed in production with
--   23514  new row for relation "business_payout_accounts" violates check constraint "payout_has_a_subaccount"
-- after Flutterwave had already created the subaccount. The repository's migration 021 names that rule "payout_has_subaccount" (no "a"),
-- so the live database was not built from 021 as written: its constraint was created separately and does not look at the column the app writes
-- (flutterwave_subaccount_id). This migration makes the live database match what the app writes, WITHOUT weakening the rule:
-- a payout row must still carry a subaccount id.
--
-- WHAT:
--   1. Makes sure the canonical column flutterwave_subaccount_id exists on business_payout_accounts and business_delivery_settings.
--   2. If an older column named flw_subaccount_id exists, COPIES its values into flutterwave_subaccount_id where that is empty. The old column is kept; nothing is deleted.
--   3. Inspects the live "payout_has_a_subaccount" / "payout_has_subaccount" check. If it already tests flutterwave_subaccount_id it is KEPT as it is.
--      Otherwise it is replaced by the same rule on the right columns: subaccount_code IS NOT NULL OR flutterwave_subaccount_id IS NOT NULL.
--      If any existing row would violate the rule, the migration stops with an error and changes nothing.
--   4. Adds save_flw_payout_account(): writes the payout account AND the delivery settings' subaccount in ONE transaction, so a failed save can no longer
--      leave one table changed and the other not, and an existing payout account is untouched when an update fails.

-- ===== 1. Canonical columns =====
alter table public.business_delivery_settings add column if not exists flutterwave_subaccount_id text check (flutterwave_subaccount_id ~ '^RS_[A-Za-z0-9]+$');
alter table public.business_payout_accounts add column if not exists flutterwave_subaccount_id text unique check (flutterwave_subaccount_id ~ '^RS_[A-Za-z0-9]+$');
-- Legacy Paystack column: rows created for Flutterwave have no Paystack code. (Already done by 021; repeated so this migration stands on its own.)
alter table public.business_payout_accounts alter column subaccount_code drop not null;

-- ===== 2. Copy values forward from the older column name, if this database has it. Never deletes or overwrites. =====
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'business_payout_accounts' and column_name = 'flw_subaccount_id') then
    execute $q$update public.business_payout_accounts p set flutterwave_subaccount_id = p.flw_subaccount_id
               where p.flutterwave_subaccount_id is null and p.flw_subaccount_id ~ '^RS_[A-Za-z0-9]+$'
                 and not exists (select 1 from public.business_payout_accounts o where o.flutterwave_subaccount_id = p.flw_subaccount_id)$q$;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'business_delivery_settings' and column_name = 'flw_subaccount_id') then
    execute $q$update public.business_delivery_settings d set flutterwave_subaccount_id = d.flw_subaccount_id
               where d.flutterwave_subaccount_id is null and d.flw_subaccount_id ~ '^RS_[A-Za-z0-9]+$'$q$;
  end if;
end $$;

-- ===== 3. The "has a subaccount" rule: keep it if it is already correct, otherwise restate it on the right columns =====
do $$
declare c record; ok boolean := false;
begin
  for c in select conname, pg_get_constraintdef(oid) as def from pg_constraint
           where conrelid = 'public.business_payout_accounts'::regclass and contype = 'c' and conname in ('payout_has_a_subaccount', 'payout_has_subaccount')
  loop
    if c.def ilike '%flutterwave_subaccount_id%' and c.def ilike '%is not null%' then
      ok := true;  -- already tests the column the app writes: keep it exactly as it is
    else
      execute format('alter table public.business_payout_accounts drop constraint %I', c.conname);
    end if;
  end loop;
  if not ok then
    if exists (select 1 from public.business_payout_accounts where subaccount_code is null and flutterwave_subaccount_id is null) then
      raise exception 'business_payout_accounts has rows with no subaccount id at all; fix or remove those rows by hand, then run this migration again. Nothing was changed.';
    end if;
    alter table public.business_payout_accounts add constraint payout_has_a_subaccount check (subaccount_code is not null or flutterwave_subaccount_id is not null);
  end if;
end $$;

-- ===== 4. Atomic save: payout account + delivery settings subaccount, one transaction =====
-- Called only by the server (service role) AFTER Flutterwave verified the bank account and returned a real RS_... subaccount id.
-- The unique rule on flutterwave_subaccount_id still applies (23505 if another business already uses that subaccount).
-- An existing Paystack subaccount_code on an old row is left alone.
create or replace function public.save_flw_payout_account(p_user uuid, p_bank_code text, p_bank_name text, p_account_name text, p_last4 text, p_subaccount text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_subaccount is null or p_subaccount !~ '^RS_[A-Za-z0-9]+$' then
    raise exception 'save_flw_payout_account: p_subaccount must be a Flutterwave subaccount id (RS_...)' using errcode = '22023';
  end if;
  insert into business_payout_accounts (user_id, bank_code, bank_name, account_name, account_last4, flutterwave_subaccount_id)
    values (p_user, p_bank_code, p_bank_name, p_account_name, p_last4, p_subaccount)
    on conflict (user_id) do update set bank_code = excluded.bank_code, bank_name = excluded.bank_name, account_name = excluded.account_name,
      account_last4 = excluded.account_last4, flutterwave_subaccount_id = excluded.flutterwave_subaccount_id;
  insert into business_delivery_settings (user_id, flutterwave_subaccount_id) values (p_user, p_subaccount)
    on conflict (user_id) do update set flutterwave_subaccount_id = excluded.flutterwave_subaccount_id;
end $$;
revoke execute on function public.save_flw_payout_account(uuid, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.save_flw_payout_account(uuid, text, text, text, text, text) to service_role;

-- Make the new function visible to the API straight away.
notify pgrst, 'reload schema';
