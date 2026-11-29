-- Gaps in Ecobee readings are estimated from the session's own readings
-- ('estimated') instead of holding billing, and a month freezes as soon as
-- its heater charges have been invoiced.
do $$
declare c text;
begin
  for c in select conname from pg_constraint
    where conrelid = 'public.heater_use_entries'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) like '%runtime_verification_status%'
  loop
    execute format('alter table public.heater_use_entries drop constraint %I', c);
  end loop;
end $$;
alter table public.heater_use_entries
  add constraint heater_use_entries_runtime_verification_status_check
  check (runtime_verification_status is null or runtime_verification_status in
    ('pending', 'verified', 'estimated', 'partial', 'failed', 'manual', 'legacy'));

create or replace function public.bill_heater_use_entry()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  heat_rate_cents_per_hour integer := 1300;
  ac_standard_rate_cents_per_hour integer := 200;
  ac_bulk_rate_cents_per_hour integer := 150;
  ac_bulk_threshold_hours numeric := 8;
  applied_rate_cents_per_hour integer;
  runtime_hours numeric;
  total_cents integer;
  participant_count integer;
  base_cents integer;
  extra_cents integer;
  reason_text text;
  participant record;
begin
  if new.start_at is null or new.end_at is null then
    return new;
  end if;

  if exists (
    select 1
    from public.billing_line_items
    where heater_use_entry_id = new.id
      and (
        payment_recorded_at is not null
        or posted_to_stripe_at is not null
        or stripe_invoice_id is not null
      )
  ) then
    return new;
  end if;

  -- Measured equipment time once Ecobee (or a manager) has confirmed it;
  -- until then the open session time is a provisional charge that monthly
  -- billing holds back from invoicing.
  runtime_hours := case
    when new.runtime_verification_status in ('verified', 'estimated', 'partial', 'manual')
     and new.measured_runtime_minutes is not null
      then new.measured_runtime_minutes / 60.0
    else extract(epoch from (new.end_at - new.start_at)) / 3600.0
  end;
  reason_text := case
    when coalesce(new.system_type, 'heat') = 'ac' then 'AC use'
    else 'Heater use'
  end;
  applied_rate_cents_per_hour := case
    when coalesce(new.system_type, 'heat') = 'ac' and runtime_hours > ac_bulk_threshold_hours then ac_bulk_rate_cents_per_hour
    when coalesce(new.system_type, 'heat') = 'ac' then ac_standard_rate_cents_per_hour
    else heat_rate_cents_per_hour
  end;

  total_cents := greatest(
    0,
    ceiling(runtime_hours * applied_rate_cents_per_hour)::integer
  );

  delete from public.billing_line_items
  where heater_use_entry_id = new.id
    and payment_recorded_at is null
    and posted_to_stripe_at is null
    and stripe_invoice_id is null;

  if total_cents = 0 then
    return new;
  end if;

  if new.group_pay then
    select count(*)
    into participant_count
    from public.heater_use_group_members
    where heater_use_entry_id = new.id;

    if participant_count = 0 then
      insert into public.admin_alerts (alert_kind, account_member_id, context)
      values (
        'heater_group_pay_without_members',
        new.responsible_member_id,
        jsonb_build_object('heater_use_entry_id', new.id)
      );
      return new;
    end if;

    base_cents := total_cents / participant_count;
    extra_cents := total_cents % participant_count;

    for participant in
      select
        account_member_id,
        row_number() over (order by added_at, account_member_id) as participant_index
      from public.heater_use_group_members
      where heater_use_entry_id = new.id
    loop
      insert into public.billing_line_items (
        account_member_id,
        heater_use_entry_id,
        amount_cents,
        reason
      ) values (
        participant.account_member_id,
        new.id,
        base_cents + case when participant.participant_index <= extra_cents then 1 else 0 end,
        reason_text || ' group share'
      )
      on conflict do nothing;
    end loop;
  elsif new.responsible_member_id is not null then
    insert into public.billing_line_items (
      account_member_id,
      heater_use_entry_id,
      amount_cents,
      reason
    ) values (
      new.responsible_member_id,
      new.id,
      total_cents,
      reason_text
    )
    on conflict do nothing;
  end if;

  return new;
end;
$function$;


-- This month is always measured. Last month only until its heater charges
-- have been invoiced; after that it, and everything older, keeps its charges.
create or replace function app_private.runtime_measurable(p_used_on date, p_start_at timestamptz)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select date_trunc('month', (now() at time zone 'America/Los_Angeles'))::date as this_month,
           (date_trunc('month', (now() at time zone 'America/Los_Angeles')) - interval '1 month')::date as last_month,
           coalesce(p_used_on, (p_start_at at time zone 'America/Los_Angeles')::date) as service_day
  )
  select b.service_day >= b.this_month
    or (b.service_day >= b.last_month and not exists (
      select 1 from public.billing_line_items li
      join public.heater_use_entries h on h.id = li.heater_use_entry_id
      where h.used_on >= b.last_month and h.used_on < b.this_month
        and (li.stripe_invoice_id is not null or li.posted_to_stripe_at is not null)))
  from bounds b;
$$;

create or replace function public.runtime_measurable(p_used_on date, p_start_at timestamptz)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select app_private.runtime_measurable(p_used_on, p_start_at); $$;
revoke all on function public.runtime_measurable(date, timestamptz) from public, anon, authenticated;
grant execute on function public.runtime_measurable(date, timestamptz) to service_role;

notify pgrst, 'reload schema';
