-- Operations Hub. Deploy after this migration has been applied by Owner.
begin;

create table if not exists public.wuus_email_campaigns (
  id uuid primary key,
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  status text not null default 'draft'
    check (status in ('draft', 'creating', 'prepared', 'sending', 'submitted', 'uncertain')),
  version integer not null default 0 check (version >= 0),
  provider_id uuid unique,
  provider_status text,
  provider_segment_id uuid,
  provider_from text,
  provider_content jsonb,
  recipient_count integer check (recipient_count >= 0),
  actor_id uuid not null,
  updated_at timestamptz not null default now()
);

alter table public.wuus_email_campaigns enable row level security;
alter table public.wuus_email_campaigns
  add column if not exists csv_count integer check (csv_count between 1 and 1000),
  add column if not exists csv_recipients text[],
  add column if not exists provider_import_id uuid;
revoke all on public.wuus_email_campaigns from public, anon, authenticated;
grant select, insert, update on public.wuus_email_campaigns to service_role;
notify pgrst, 'reload schema';

commit;
