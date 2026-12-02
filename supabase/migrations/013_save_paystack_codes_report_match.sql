-- 013: stop losing Paystack subscription codes when webhooks arrive out of order.
-- Problem: Paystack sends `subscription.create` and `charge.success` almost together. `charge.success` has to call Paystack to verify the payment first,
-- so `subscription.create` is usually handled FIRST, when our subscription row has no customer code yet. save_paystack_codes then matched nothing,
-- said nothing, and the webhook answered 200 so Paystack never retried. The codes were lost, so cancelling in My Corner could never tell Paystack to stop charging.
-- Fix: the function now reports what happened so the webhook can ask Paystack to retry.
--    > 0  codes saved
--      0  no matching subscription YET (payment not settled): the webhook answers 500 and Paystack retries later
--     -1  the plan code is not one of ours: nothing to do, never retried
-- The matching rules are exactly the ones from 009. Only the return value is new.
drop function public.save_paystack_codes(text, text, text, text, text);
create function public.save_paystack_codes(p_customer_code text, p_subscription_code text, p_email_token text, p_email text, p_plan_code text default null) returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_plan_code is not null and not exists (select 1 from subscription_plans where paystack_plan_monthly = p_plan_code or paystack_plan_annual = p_plan_code) then return -1; end if;
  update subscriptions s set paystack_subscription_code = p_subscription_code, paystack_email_token = p_email_token
    from subscription_plans pl
   where pl.id = s.plan_id and s.paystack_customer_code = p_customer_code and (
     (p_plan_code is not null and p_plan_code = case s.billing_interval when 'monthly' then pl.paystack_plan_monthly else pl.paystack_plan_annual end)
     or (p_plan_code is null and (select count(*) from subscriptions x where x.paystack_customer_code = p_customer_code) = 1));
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.save_paystack_codes(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.save_paystack_codes(text, text, text, text, text) to service_role;
