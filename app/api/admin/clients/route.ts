import { jsonResponse, readJson, RequestError } from '@/lib/inquiry';
import { requireOwner, serviceClient } from '@/lib/inquiry-server';
import { record, startInquiryReview, validateClient, validateClientVersion, validateSalesNotes, validateSalesUpdate, type Client } from '@/lib/client-workspace';
import { applyDocumentCommand, hasLegacyMilestones, validateDocumentCommand } from '@/lib/client-documents';

const fields = 'id,request_id,hotel_name,contact_name,email,website_url,source,notes,status,created_at,sales_record,sales_version,sales_stage,intake:request_payload->intake';

function failed(error: unknown) {
  if (error instanceof RequestError) return jsonResponse({ error: error.message }, error.status);
  return jsonResponse({ error: 'Dashboard belum dapat digunakan. Periksa koneksi dan SQL 04-sales-workspace.sql.' }, 503);
}

export async function GET(request: Request) {
  try {
    await requireOwner(request);
    const params = new URL(request.url).searchParams;
    const raw = params.get('page') ?? '0';
    if (!/^\d{1,5}$/.test(raw)) throw new RequestError('Halaman tidak valid.');
    const page = Number(raw);
    const db = serviceClient();
    if (params.get('view') === 'inquiries') {
      const status = params.get('status') ?? 'open';
      if (!['open', 'handled', 'all'].includes(status)) throw new RequestError('Filter inquiry tidak valid.');
      const webSource = 'or(source.is.null,source.neq.manual)';
      const stage = status === 'open' ? 'or(sales_stage.eq.intake,and(sales_stage.is.null,status.neq.archived))'
        : status === 'handled' ? 'or(sales_stage.neq.intake,and(sales_stage.is.null,status.eq.archived))' : undefined;
      const query = db.from('hospitality_inquiries').select(fields, { count: 'exact' })
        .or(stage ? `and(${webSource},${stage})` : 'source.is.null,source.neq.manual');
      const { data, error, count } = await query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(page * 50, page * 50 + 49);
      if (error || count === null) throw new Error('Inquiry list unavailable');
      return jsonResponse({ clients: data, totals: {}, count, hasMore: (page + 1) * 50 < count });
    }
    const [list, summary] = await Promise.all([
      db.from('hospitality_inquiries').select(fields)
        .order('created_at', { ascending: false }).order('id', { ascending: false })
        .range(page * 50, page * 50 + 49),
      db.rpc('wuus_sales_summary'),
    ]);
    if (list.error || summary.error) throw new Error('Read failed');
    const totals = Object.fromEntries((summary.data as {stage: string; total: number}[]).map(row => [row.stage, Number(row.total)]));
    const count = Object.values(totals).reduce((sum, total) => sum + total, 0);
    return jsonResponse({ clients: list.data, totals, count, hasMore: (page + 1) * 50 < count });
  } catch (error) { return failed(error); }
}

export async function POST(request: Request) {
  try {
    await requireOwner(request);
    const input = validateClient(await readJson(request));
    const db = serviceClient();
    const { data, error } = await db.from('hospitality_inquiries').insert(input).select(fields).single();
    if (!error) return jsonResponse({ client: data }, 201);
    if (error.code !== '23505') throw new Error('Insert failed');
    const { data: saved, error: lookupError } = await db.from('hospitality_inquiries').select(fields)
      .eq('request_id', input.request_id).eq('source', 'manual').maybeSingle();
    if (lookupError) throw new Error('Lookup failed');
    if (saved && saved.hotel_name === input.hotel_name && saved.contact_name === input.contact_name && saved.email === input.email && saved.notes === input.notes) {
      return jsonResponse({ client: saved });
    }
    throw new RequestError('Permintaan ini sudah pernah disimpan dengan isi berbeda. Muat ulang daftar.', 409);
  } catch (error) { return failed(error); }
}

export async function PATCH(request: Request) {
  try {
    const ownerId = await requireOwner(request);
    const body = record(await readJson(request, 96_000));
    const { id, version } = validateClientVersion(body);
    const db = serviceClient();
    const { data: current, error: readError } = await db.from('hospitality_inquiries')
      .select(fields).eq('id', id).eq('sales_version', version).maybeSingle();
    if (readError) throw new Error('Read failed');
    if (!current) throw new RequestError('Catatan telah berubah. Salin perubahan Anda sebelum memuat ulang.', 409);
    const client = current as unknown as Client;
    const { stage, sales } = body.action === 'reviewInquiry'
      ? startInquiryReview(client)
      : body.action !== undefined
      ? applyDocumentCommand(client, validateDocumentCommand(body), ownerId)
      : client.sales_record.workflow
        ? { stage: client.sales_stage, sales: { ...client.sales_record, ...validateSalesNotes(body.sales) } }
        : validateSalesUpdate(body);
    if (!client.sales_record.workflow && body.action === undefined && !hasLegacyMilestones(client.sales_record)) {
      if (hasLegacyMilestones(sales) || (stage !== client.sales_stage && stage !== 'intake' && stage !== 'discovery' && stage !== 'closed')) {
        throw new RequestError('Catat dokumen baru melalui alur proposal dan persetujuan.');
      }
    }
    const { data, error } = await db.from('hospitality_inquiries')
      .update({ sales_record: sales, sales_version: version + 1, sales_stage: stage })
      .eq('id', id).eq('sales_version', version).select(fields).maybeSingle();
    if (error) throw new Error('Write failed');
    if (!data) throw new RequestError('Catatan telah berubah. Salin perubahan Anda sebelum memuat ulang.', 409);
    return jsonResponse({ client: data });
  } catch (error) { return failed(error); }
}
