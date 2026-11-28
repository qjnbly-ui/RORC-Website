-- Bill thermostat use on the heating/cooling time Ecobee actually measured,
-- not on how long a session was left open. A session's start/end stay as the
-- true record of when it was open; measured minutes are stored beside them.

alter table public.heater_use_entries
  add column if not exists measured_runtime_minutes numeric
    check (measured_runtime_minutes is null or measured_runtime_minutes >= 0),
  add column if not exists runtime_verification_status text
    check (runtime_verification_status is null or runtime_verification_status in
      ('pending', 'verified', 'partial', 'failed', 'manual', 'legacy')),
  add column if not exists runtime_verified_at timestamptz,
  add column if not exists runtime_verification_detail jsonb;

comment on column public.heater_use_entries.measured_runtime_minutes is
  'Minutes Ecobee reported the heat (aux/comp heat) or cooling (comp cool) stage running. Fan time is excluded.';
comment on column public.heater_use_entries.runtime_verification_status is
  'pending: waiting for Ecobee; verified: complete readings; partial: readings missing; failed: Ecobee had no report; manual: a manager reviewed it; legacy: closed before measured billing.';

create index if not exists idx_heater_use_entries_runtime_pending
  on public.heater_use_entries (end_at)
  where end_at is not null and runtime_verification_status = 'pending';

-- Backfill before the billing trigger watches these columns, so existing
-- charges are not rebuilt. Already billed/paid or older rows keep session billing.
update public.heater_use_entries h
set runtime_verification_status = case
  when h.end_at > now() - interval '35 days'
   and h.end_at > h.start_at
   and not exists (
     select 1 from public.billing_line_items b
     where b.heater_use_entry_id = h.id
       and (b.payment_recorded_at is not null or b.posted_to_stripe_at is not null or b.stripe_invoice_id is not null)
   ) then 'pending'
  else 'legacy' end
where h.end_at is not null and h.runtime_verification_status is null;

-- 2026-11-22 incident: timer failed; Ecobee export showed 44h 34m of heat.
-- The charge itself was waived separately and stays locked at $0.
update public.heater_use_entries
set measured_runtime_minutes = 2674,
    runtime_verification_status = 'manual',
    runtime_verified_at = now(),
    runtime_verification_detail = jsonb_build_object(
      'source', 'Ecobee equipment report export',
      'measuredMinutes', 2674,
      'missingHours', 4,
      'note', 'Session open 128h 35m because the timer shutoff failed. Charge waived.')
where id = '0e1ba7f3-f4e0-455a-b2d6-8505c86b985e';

-- Closing a session or editing its window (re)queues Ecobee verification.
create or replace function app_private.queue_runtime_verification()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.end_at is null then
    if tg_op = 'UPDATE' and old.end_at is not null then
      new.runtime_verification_status := null;
      new.measured_runtime_minutes := null;
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.runtime_verification_status is null then
      new.runtime_verification_status := 'pending';
    end if;
    return new;
  end if;

  if (old.end_at is null
      or new.start_at is distinct from old.start_at
      or new.end_at is distinct from old.end_at
      or new.system_type is distinct from old.system_type)
     and new.measured_runtime_minutes is not distinct from old.measured_runtime_minutes
     and new.runtime_verification_status is not distinct from old.runtime_verification_status then
    new.runtime_verification_status := 'pending';
    new.measured_runtime_minutes := null;
    new.runtime_verified_at := null;
    new.runtime_verification_detail := null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_queue_runtime_verification on public.heater_use_entries;
create trigger trg_queue_runtime_verification
  before insert or update on public.heater_use_entries
  for each row execute function app_private.queue_runtime_verification();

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
    when new.runtime_verification_status in ('verified', 'partial', 'manual')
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

drop trigger if exists trg_bill_heater_use_entry on public.heater_use_entries;
create trigger trg_bill_heater_use_entry
  after insert or update of start_at, end_at, system_type, group_pay, responsible_member_id,
    measured_runtime_minutes, runtime_verification_status
  on public.heater_use_entries
  for each row when (new.end_at is not null)
  execute function public.bill_heater_use_entry();

create or replace view public.heater_use_entries_with_duration
with (security_invoker = true) as
select id, used_on, event, responsible_member_id, group_pay, turn_heater_on, start_at, end_at, paid,
  set_a_timer, timer_start, timer_stop, note, created_at, updated_at, system_type, target_temperature_f,
  case when start_at is null or end_at is null then null::numeric
    else extract(epoch from (end_at - start_at)) / 3600::numeric end as run_hours,
  measured_runtime_minutes, runtime_verification_status, runtime_verified_at, runtime_verification_detail
from public.heater_use_entries hue;

-- Ecobee 5-minute runtime history, kept locally so sessions are measured from
-- stored data instead of one Ecobee call per session. Ecobee allows one report
-- request per 15 minutes, so a single sync fills this for every thermostat.
create table if not exists public.thermostat_runtime_intervals (
  thermostat_id text not null,
  interval_start timestamptz not null,
  has_data boolean not null default false,
  heat_seconds integer check (heat_seconds between 0 and 300),
  cool_seconds integer check (cool_seconds between 0 and 300),
  fan_seconds integer check (fan_seconds between 0 and 300),
  indoor_temp_f numeric,
  outdoor_temp_f numeric,
  heat_setpoint_f numeric,
  cool_setpoint_f numeric,
  indoor_humidity numeric,
  outdoor_humidity numeric,
  hvac_mode text,
  calendar_event text,
  fetched_at timestamptz not null default now(),
  primary key (thermostat_id, interval_start)
);
create index if not exists idx_thermostat_runtime_intervals_data
  on public.thermostat_runtime_intervals (thermostat_id, interval_start desc) where has_data;
alter table public.thermostat_runtime_intervals enable row level security;
revoke all on public.thermostat_runtime_intervals from public, anon, authenticated;
grant select on public.thermostat_runtime_intervals to authenticated;
grant all on public.thermostat_runtime_intervals to service_role;
drop policy if exists thermostat_runtime_intervals_admin_read on public.thermostat_runtime_intervals;
create policy thermostat_runtime_intervals_admin_read on public.thermostat_runtime_intervals
  for select to authenticated using (public.is_admin());

create table if not exists public.thermostat_runtime_sync (
  id text primary key default 'ecobee',
  last_request_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  last_window_start timestamptz,
  last_window_end timestamptz,
  last_rows_saved integer
);
insert into public.thermostat_runtime_sync (id) values ('ecobee') on conflict do nothing;
alter table public.thermostat_runtime_sync enable row level security;
revoke all on public.thermostat_runtime_sync from public, anon, authenticated;
grant select on public.thermostat_runtime_sync to authenticated;
grant all on public.thermostat_runtime_sync to service_role;
drop policy if exists thermostat_runtime_sync_admin_read on public.thermostat_runtime_sync;
create policy thermostat_runtime_sync_admin_read on public.thermostat_runtime_sync
  for select to authenticated using (public.is_admin());

-- Atomically reserve the one report request Ecobee allows per 15 minutes, so
-- overlapping cron runs can never send two.
create or replace function public.claim_ecobee_report_slot()
returns boolean
language sql
volatile
security definer
set search_path = ''
as $$
  with claimed as (
    update public.thermostat_runtime_sync
    set last_request_at = now()
    where id = 'ecobee'
      and (last_request_at is null or last_request_at < now() - interval '14 minutes')
    returning 1
  )
  select exists (select 1 from claimed);
$$;

-- A later fetch never erases a reading with a blank one.
create or replace function public.save_thermostat_runtime_intervals(intervals jsonb)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare saved integer;
begin
  insert into public.thermostat_runtime_intervals as t (
    thermostat_id, interval_start, has_data, heat_seconds, cool_seconds, fan_seconds,
    indoor_temp_f, outdoor_temp_f, heat_setpoint_f, cool_setpoint_f,
    indoor_humidity, outdoor_humidity, hvac_mode, calendar_event, fetched_at)
  select r.thermostat_id, r.interval_start, r.has_data, r.heat_seconds, r.cool_seconds, r.fan_seconds,
    r.indoor_temp_f, r.outdoor_temp_f, r.heat_setpoint_f, r.cool_setpoint_f,
    r.indoor_humidity, r.outdoor_humidity, r.hvac_mode, r.calendar_event, now()
  from jsonb_to_recordset(intervals) as r(
    thermostat_id text, interval_start timestamptz, has_data boolean, heat_seconds integer,
    cool_seconds integer, fan_seconds integer, indoor_temp_f numeric, outdoor_temp_f numeric,
    heat_setpoint_f numeric, cool_setpoint_f numeric, indoor_humidity numeric,
    outdoor_humidity numeric, hvac_mode text, calendar_event text)
  on conflict (thermostat_id, interval_start) do update set
    has_data = excluded.has_data, heat_seconds = excluded.heat_seconds, cool_seconds = excluded.cool_seconds,
    fan_seconds = excluded.fan_seconds, indoor_temp_f = excluded.indoor_temp_f,
    outdoor_temp_f = excluded.outdoor_temp_f, heat_setpoint_f = excluded.heat_setpoint_f,
    cool_setpoint_f = excluded.cool_setpoint_f, indoor_humidity = excluded.indoor_humidity,
    outdoor_humidity = excluded.outdoor_humidity, hvac_mode = excluded.hvac_mode,
    calendar_event = excluded.calendar_event, fetched_at = now()
  where excluded.has_data or not t.has_data;
  get diagnostics saved = row_count;
  return saved;
end;
$$;

-- Heating (or cooling) seconds inside a session window, prorating the partial
-- 5-minute intervals at each end, plus how much of the window has readings.
create or replace function public.measure_thermostat_runtime(
  p_thermostat_id text, p_system_type text, p_start timestamptz, p_end timestamptz)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'runtimeSeconds', coalesce(sum(
      case when p_system_type = 'ac' then i.cool_seconds else i.heat_seconds end
      * extract(epoch from least(i.interval_start + interval '5 minutes', p_end) - greatest(i.interval_start, p_start)) / 300.0
    ) filter (where i.has_data), 0),
    'presentIntervals', count(*) filter (where i.has_data),
    'lastDataAt', (select max(l.interval_start) from public.thermostat_runtime_intervals l
                   where l.thermostat_id = p_thermostat_id and l.has_data))
  from public.thermostat_runtime_intervals i
  where i.thermostat_id = p_thermostat_id
    and i.interval_start < p_end
    and i.interval_start + interval '5 minutes' > p_start;
$$;

revoke all on function public.claim_ecobee_report_slot(), public.save_thermostat_runtime_intervals(jsonb),
  public.measure_thermostat_runtime(text, text, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.claim_ecobee_report_slot(), public.save_thermostat_runtime_intervals(jsonb),
  public.measure_thermostat_runtime(text, text, timestamptz, timestamptz) to service_role;

notify pgrst, 'reload schema';
