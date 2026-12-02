-- 020: Paystack "Pay with Bank" (Charge API) for ONE-TIME business orders.
-- Reuses orders + payment_records + settle_paystack. Nothing here touches subscriptions, plans or pricing.
--
-- charge_channel marks a payment record whose current provider_reference was created by the Charge API (not hosted checkout),
-- so the server knows it may ask Paystack for that charge's live state (GET /charge/:reference).
alter table public.payment_records add column if not exists charge_channel text check (charge_channel in ('bank'));

-- Atomic compare-and-set on the payment record's reference. Two simultaneous submissions both read the same
-- "expected" reference; only the first UPDATE wins, the other gets 'conflict' and never reaches Paystack.
-- That is what prevents two bank debits for one order. A paid order can never be re-claimed.
create or replace function public.claim_bank_charge(p_order uuid, p_expected_ref text, p_new_ref text) returns text
language plpgsql security definer set search_path = public as $$
declare pr record; o record;
begin
  select * into o from orders where id = p_order for update;
  if not found then return 'no_order'; end if;
  if o.payment_method <> 'paystack' or o.status = 'cancelled' then return 'not_payable'; end if;
  select * into pr from payment_records where order_id = p_order for update;
  if not found then return 'no_record'; end if;
  if pr.status = 'paid' or o.payment_status = 'paid' then return 'already_paid'; end if;
  if pr.provider_reference is distinct from p_expected_ref then return 'conflict'; end if;
  update payment_records set provider_reference = p_new_ref, charge_channel = 'bank', status = 'awaiting_payment' where id = pr.id;
  update orders set payment_status = 'awaiting_payment' where id = o.id and payment_status <> 'paid';
  return 'claimed';
end $$;
revoke execute on function public.claim_bank_charge(uuid, text, text) from public, anon, authenticated;
grant execute on function public.claim_bank_charge(uuid, text, text) to service_role;
