-- Jalankan setelah skema formulir WUUS sudah terpasang.
-- Catatan penjualan hanya dibaca dan ditulis oleh server setelah verifikasi Owner.
begin;

alter table public.hospitality_inquiries
  add column if not exists sales_stage text
    check (sales_stage in ('intake', 'discovery', 'proposal', 'agreed', 'delivery', 'handover', 'completed', 'closed')),
  add column if not exists sales_record jsonb not null default '{}'::jsonb
    check (jsonb_typeof(sales_record) = 'object'),
  add column if not exists sales_version integer not null default 0
    check (sales_version >= 0);

alter table public.hospitality_inquiries enable row level security;
revoke all on public.hospitality_inquiries from public, anon, authenticated;
revoke all (sales_stage, sales_record, sales_version) on public.hospitality_inquiries from public, anon, authenticated;
grant select, insert, update on public.hospitality_inquiries to service_role;

-- Gunakan status lama hanya untuk arsip. Status lama "won" tidak membuktikan
-- adanya SKP, pembayaran, atau serah terima.
create or replace function public.wuus_sales_summary()
returns table(stage text, total bigint)
language sql stable security invoker
set search_path = ''
as $$
  select coalesce(i.sales_stage, case when i.status = 'archived' then 'closed' else 'intake' end), count(*)
  from public.hospitality_inquiries i
  group by 1;
$$;
revoke all on function public.wuus_sales_summary() from public, anon, authenticated;
grant execute on function public.wuus_sales_summary() to service_role;

-- Jeda antrean baru. Pertahankan riwayat pengiriman dan antrean sebelumnya.
drop trigger if exists queue_owner_notification on public.hospitality_inquiries;

notify pgrst, 'reload schema';
commit;
