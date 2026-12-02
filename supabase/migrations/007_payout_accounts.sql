-- Where a business's online sales are paid out. The real settlement account lives at Paystack (as a subaccount);
-- this table only keeps what the owner needs to recognise it. The full account number is never stored here.
-- Only the server writes to it (service role), and only after Paystack has verified the account.
create table public.business_payout_accounts (
  user_id uuid primary key references public.business_profiles(user_id) on delete cascade,
  bank_code text not null check (bank_code ~ '^[0-9A-Za-z]{2,10}$'),
  bank_name text not null check (char_length(bank_name) between 1 and 120),
  account_name text not null check (char_length(account_name) between 1 and 160),
  account_last4 text not null check (account_last4 ~ '^[0-9]{4}$'),
  subaccount_code text not null unique check (subaccount_code ~ '^ACCT_[A-Za-z0-9]+$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger payout_accounts_updated before update on public.business_payout_accounts for each row execute function public.set_updated_at();
alter table public.business_payout_accounts enable row level security;
create policy "owner reads own payout account" on public.business_payout_accounts for select to authenticated using (auth.uid() = user_id);
-- Deliberately no insert/update/delete policy: owners cannot point payouts anywhere without Paystack verification.
