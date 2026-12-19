-- Jalankan di Supabase WUUS setelah skema penjualan, chat website, dan 07-email-campaigns.sql.
-- Perubahan ini menambah kolom, tampilan, dan fungsi tanpa menghapus data produksi.
begin;

alter table public.wuus_email_campaigns add column if not exists csv_consent jsonb;
alter table public.wuus_chat_conversations add column if not exists resolved_at timestamptz;
grant update (resolved_at) on public.wuus_chat_conversations to service_role;

create or replace function wuus_private.reopen_wuus_chat()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status = 'waiting' and new.version > old.version then new.resolved_at := null; end if;
  return new;
end;
$$;

drop trigger if exists reopen_wuus_chat on public.wuus_chat_conversations;
create trigger reopen_wuus_chat before update of version on public.wuus_chat_conversations
for each row execute function wuus_private.reopen_wuus_chat();

create or replace view public.wuus_dashboard_contacts
with (security_invoker = true) as
select i.id, i.request_id, i.hotel_name, i.website_url, i.contact_name, i.email, i.notes,
  i.status, i.created_at, i.source, i.request_type, i.consent_at, i.consent_version,
  i.sales_stage, i.sales_record, i.sales_version,
  i.request_payload -> 'intake' as dashboard_intake,
  coalesce(i.sales_stage, case when i.status = 'archived' then 'closed' else 'intake' end) as pipeline_stage,
  (i.source is distinct from 'manual' and i.source is distinct from 'chat') as is_website,
  coalesce(i.sales_record ->> 'isTest', 'false') = 'true' as is_test,
  coalesce(nullif(i.sales_record ->> 'followUpOn', ''), '9999-12-31') as follow_up_on,
  concat_ws(' ', i.hotel_name, i.contact_name, i.email, i.website_url, i.request_id::text,
    i.request_payload #>> '{intake,whatsapp}', i.sales_record #>> '{contact,whatsapp}') as search_text,
  coalesce(i.sales_record ->> 'reviewOn', '') as review_on
from public.hospitality_inquiries i;

revoke all on public.wuus_dashboard_contacts from public, anon, authenticated;
grant select on public.wuus_dashboard_contacts to service_role;

create or replace function public.wuus_dashboard_summary(p_today text)
returns jsonb
language sql stable security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'contacts', count(*),
    'inquiries', count(*) filter (where is_website and pipeline_stage = 'intake' and review_on <= p_today),
    'followUps', count(*) filter (where follow_up_on <= p_today and pipeline_stage not in ('closed', 'completed')),
    'pipeline', coalesce((
      select jsonb_object_agg(currency, total)
      from (
        select proposal ->> 'currency' as currency, sum((proposal ->> 'total')::numeric) as total
        from public.wuus_dashboard_contacts, lateral (select sales_record #> '{workflow,proposal}' as proposal) p
        where not is_test and pipeline_stage in ('proposal', 'agreed', 'delivery', 'handover')
          and proposal ->> 'currency' in ('IDR', 'USD', 'EUR')
          and proposal ->> 'total' ~ '^[0-9]+(\.[0-9]{1,2})?$'
        group by 1
      ) amounts
    ), '{}'::jsonb)
  ) from public.wuus_dashboard_contacts where not is_test;
$$;

revoke all on function public.wuus_dashboard_summary(text) from public, anon, authenticated;
grant execute on function public.wuus_dashboard_summary(text) to service_role;

notify pgrst, 'reload schema';
commit;
