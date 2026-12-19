-- Direct campaign delivery. Apply manually in the WUUS project before deploying.
begin;

create table if not exists public.wuus_campaign_deliveries (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.wuus_email_campaigns(id),
  email text not null check (email = lower(trim(email)) and length(email) between 3 and 254),
  unsubscribe_token uuid not null unique default gen_random_uuid(),
  status text not null default 'queued' check (status in ('queued','processing','accepted','failed','blocked','uncertain')),
  provider_email_id uuid unique,
  updated_at timestamptz not null default now(),
  unique (campaign_id, email)
);
create index if not exists wuus_campaign_delivery_queue on public.wuus_campaign_deliveries(campaign_id, status, id);

create table if not exists public.wuus_campaign_optouts (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.wuus_campaign_deliveries enable row level security;
alter table public.wuus_campaign_optouts enable row level security;
revoke all on public.wuus_campaign_deliveries, public.wuus_campaign_optouts from public, anon, authenticated;
grant select, update on public.wuus_campaign_deliveries to service_role;
grant select on public.wuus_campaign_optouts to service_role;

create or replace function public.wuus_queue_campaign(
  p_id uuid, p_version int, p_owner uuid, p_recipients text[],
  p_consent jsonb, p_payload jsonb
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(cardinality(p_recipients), 0) not between 1 and 1000 then
    return false;
  end if;

  update public.wuus_email_campaigns
    set status = 'sending', provider_status = 'direct', version = version + 1,
        actor_id = p_owner, updated_at = now(), recipient_count = cardinality(p_recipients),
        csv_consent = p_consent, provider_content = p_payload
    where id = p_id and version = p_version and status = 'draft'
      and provider_id is null and provider_segment_id is null and p_recipients <@ csv_recipients;
  if not found then return false; end if;

  insert into public.wuus_campaign_deliveries(campaign_id, email)
    select p_id, address from unnest(p_recipients) as address;
  return true;
end;
$$;

create or replace function public.wuus_claim_campaign_deliveries(p_id uuid)
returns table(id uuid, email text, unsubscribe_token uuid)
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.wuus_email_campaigns c
    where c.id = p_id and c.status = 'sending' and c.provider_status = 'direct' for update;
  if not found then return; end if;

  update public.wuus_campaign_deliveries d set status = 'uncertain', updated_at = now()
    where d.campaign_id = p_id and d.status = 'processing' and d.updated_at < now() - interval '2 minutes';
  if exists (select 1 from public.wuus_campaign_deliveries d where d.campaign_id = p_id and d.status = 'processing') then
    return;
  end if;

  return query
    update public.wuus_campaign_deliveries d set status = 'processing', updated_at = now()
      where d.id in (
        select candidate.id from public.wuus_campaign_deliveries candidate
          where candidate.campaign_id = p_id and candidate.status = 'queued'
          order by candidate.id limit 10
      )
      returning d.id, d.email, d.unsubscribe_token;
end;
$$;

create or replace function public.wuus_campaign_delivery_summary(p_id uuid)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'queued', count(*) filter (where status = 'queued'),
    'processing', count(*) filter (where status = 'processing'),
    'accepted', count(*) filter (where status = 'accepted'),
    'failed', count(*) filter (where status = 'failed'),
    'blocked', count(*) filter (where status = 'blocked'),
    'uncertain', count(*) filter (where status = 'uncertain')
  ) from public.wuus_campaign_deliveries where campaign_id = p_id;
$$;

create or replace function public.wuus_campaign_blocked_addresses(p_emails text[])
returns setof text
language sql stable security definer set search_path = '' as $$
  select email from public.wuus_campaign_optouts where email = any(p_emails);
$$;

create or replace function public.wuus_campaign_unsubscribe(p_token uuid, p_apply boolean)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare recipient text;
begin
  select email into recipient from public.wuus_campaign_deliveries where unsubscribe_token = p_token;
  if not found then return false; end if;
  if p_apply then
    insert into public.wuus_campaign_optouts(email) values (recipient) on conflict do nothing;
  end if;
  return true;
end;
$$;

revoke all on function public.wuus_queue_campaign(uuid,int,uuid,text[],jsonb,jsonb),
  public.wuus_claim_campaign_deliveries(uuid), public.wuus_campaign_delivery_summary(uuid),
  public.wuus_campaign_blocked_addresses(text[]),
  public.wuus_campaign_unsubscribe(uuid,boolean) from public, anon, authenticated;
grant execute on function public.wuus_queue_campaign(uuid,int,uuid,text[],jsonb,jsonb),
  public.wuus_claim_campaign_deliveries(uuid), public.wuus_campaign_delivery_summary(uuid),
  public.wuus_campaign_blocked_addresses(text[]),
  public.wuus_campaign_unsubscribe(uuid,boolean) to service_role;

notify pgrst, 'reload schema';
commit;
