-- Only this month's and last month's sessions are measured against Ecobee.
-- Last month stays open because month-end sessions settle after midnight and
-- that month is invoiced during this one. Anything older is left as billed.
create or replace function app_private.runtime_measurable(p_used_on date, p_start_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(p_used_on, (p_start_at at time zone 'America/Los_Angeles')::date)
    >= (date_trunc('month', (now() at time zone 'America/Los_Angeles')) - interval '1 month')::date;
$$;

create or replace function app_private.queue_runtime_verification()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  queued text;
begin
  if new.end_at is null then
    if tg_op = 'UPDATE' and old.end_at is not null then
      new.runtime_verification_status := null;
      new.measured_runtime_minutes := null;
    end if;
    return new;
  end if;

  queued := case when app_private.runtime_measurable(new.used_on, new.start_at) then 'pending' else 'legacy' end;

  if tg_op = 'INSERT' then
    if new.runtime_verification_status is null then
      new.runtime_verification_status := queued;
    end if;
    return new;
  end if;

  if (old.end_at is null
      or new.start_at is distinct from old.start_at
      or new.end_at is distinct from old.end_at
      or new.system_type is distinct from old.system_type)
     and new.measured_runtime_minutes is not distinct from old.measured_runtime_minutes
     and new.runtime_verification_status is not distinct from old.runtime_verification_status then
    new.runtime_verification_status := queued;
    new.measured_runtime_minutes := null;
    new.runtime_verified_at := null;
    new.runtime_verification_detail := null;
  end if;
  return new;
end;
$$;
