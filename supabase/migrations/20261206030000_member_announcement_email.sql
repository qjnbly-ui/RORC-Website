alter table public.account_members
  add column if not exists announcement_email_enabled boolean not null default true;
