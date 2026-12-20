-- Apply manually in the WUUS project after SQL 08 and 09.
begin;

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
  coalesce(i.sales_record ->> 'reviewOn', '') as review_on,
  case when i.sales_record ? 'campaignId' then nullif(i.sales_record ->> 'campaignId', '')
    when i.request_payload #>> '{intake,attribution,source}' = 'wuus'
      and i.request_payload #>> '{intake,attribution,medium}' = 'email'
    then i.request_payload #>> '{intake,attribution,campaign}'
  end as email_campaign_id
from public.hospitality_inquiries i;

create or replace function public.wuus_campaign_sales_summary(p_id uuid)
returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'accepted', case when c.provider_status = 'direct'
      then (select count(*) from public.wuus_campaign_deliveries d where d.campaign_id = c.id and d.status = 'accepted')
      else null end,
    'responses', milestones.responses, 'closed', milestones.closed, 'depositPaid', milestones.deposit_paid
  )
  from public.wuus_email_campaigns c
  cross join lateral (
    select count(*) as responses,
      count(*) filter (where nullif(sales_record #>> '{workflow,acceptance,on}', '') is not null
        or (not (sales_record ? 'workflow') and (
          nullif(sales_record ->> 'dpPaidOn', '') is not null
          or (pipeline_stage in ('agreed', 'delivery', 'handover', 'completed') and nullif(sales_record ->> 'proposalRef', '') is not null)
        ))) as closed,
      count(*) filter (where nullif(sales_record #>> '{workflow,depositPayment,on}', '') is not null
        or nullif(sales_record ->> 'dpPaidOn', '') is not null) as deposit_paid
    from public.wuus_dashboard_contacts
    where not is_test and email_campaign_id = c.id::text
  ) milestones
  where c.id = p_id;
$$;

revoke all on public.wuus_dashboard_contacts from public, anon, authenticated;
grant select on public.wuus_dashboard_contacts to service_role;
revoke all on function public.wuus_campaign_sales_summary(uuid) from public, anon, authenticated;
grant execute on function public.wuus_campaign_sales_summary(uuid) to service_role;

notify pgrst, 'reload schema';
commit;
