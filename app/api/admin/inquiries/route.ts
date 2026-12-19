import { INQUIRY_STATUSES, jsonResponse, readJson, RequestError, validateStatusChange } from '@/lib/inquiry';
import { requireOwner, serviceClient } from '@/lib/inquiry-server';
import { adminListParams, contactSearchPattern } from '@/lib/admin-list';

export const runtime = 'nodejs';

function failure(error: unknown) {
  return error instanceof RequestError
    ? jsonResponse({ error: error.message }, error.status)
    : jsonResponse({ error: 'Layanan permintaan belum tersedia. Silakan coba lagi.' }, 503);
}

export async function GET(request: Request) {
  try {
    await requireOwner(request);
    const params = new URL(request.url).searchParams;
    const { page, term, from, to, oldestFirst } = adminListParams(params);
    if (params.get('view') === 'archive') {
      const status = params.get('status');
      const query = serviceClient().from('wuus_dashboard_contacts')
        .select('id,request_id,hotel_name,website_url,contact_name,email,notes,status,created_at,source,request_type,consent_at,consent_version,pipeline_stage', { count: 'exact' })
        .eq('is_website', true).eq('is_test', false);
      if (status && status !== 'all') {
        if (!INQUIRY_STATUSES.some(value => value === status)) throw new RequestError('Status arsip tidak valid.');
        query.eq('status', status);
      }
      if (term) query.ilike('search_text', contactSearchPattern(term));
      if (from) query.gte('created_at', from + 'T00:00:00+07:00');
      if (to) query.lte('created_at', to + 'T23:59:59.999999+07:00');
      const { data, error, count } = await query.order('created_at', { ascending: oldestFirst }).order('id', { ascending: oldestFirst }).range(page * 100, page * 100 + 99);
      if (error || count === null) throw new Error('Archive unavailable');
      return jsonResponse({ inquiries: data, page, count, hasMore: (page + 1) * 100 < count });
    }
    const { data, error } = await serviceClient().from('hospitality_inquiries')
      .select('id,request_id,hotel_name,website_url,contact_name,email,notes,status,created_at,source,request_type,consent_at,consent_version')
      .order('created_at', { ascending: false }).order('id', { ascending: false }).range(page * 100, page * 100 + 100);
    if (error) throw new Error('Read failed.');
    return jsonResponse({ inquiries: (data ?? []).slice(0,100), page, hasMore: (data?.length ?? 0) > 100 });
  } catch (error) { return failure(error); }
}

export async function PATCH(request: Request) {
  try {
    await requireOwner(request);
    const input = validateStatusChange(await readJson(request));
    const { data, error } = await serviceClient().from('hospitality_inquiries')
      .update({ status: input.status }).eq('id', input.id).select('id,status').maybeSingle();
    if (error) throw new Error('Update failed.');
    if (!data) return jsonResponse({ error: 'Permintaan tidak ditemukan.' }, 404);
    return jsonResponse({ inquiry: data });
  } catch (error) { return failure(error); }
}
