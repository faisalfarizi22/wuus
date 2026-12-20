import { jsonResponse, readJson, RequestError } from '@/lib/inquiry';
import { requireOwner, serviceClient } from '@/lib/inquiry-server';
import { clientStage, dashboardDate, record, stages, startInquiryReview, validateClient, validateClientVersion, validateContact, validateContactIdentity, validateSalesNotes, validateSalesUpdate, type Client } from '@/lib/client-workspace';
import { applyDocumentCommand, DOCUMENT_ACTIONS, hasLegacyMilestones, jakartaDate, validateDocumentCommand, type DocumentAction } from '@/lib/client-documents';
import { adminListParams, contactSearchPattern, escapeLike } from '@/lib/admin-list';
import { campaignId } from '@/lib/email-campaign';

const writeFields = 'id,request_id,hotel_name,contact_name,email,website_url,source,notes,status,created_at,sales_record,sales_version,sales_stage,request_type,intake:request_payload->intake';
const readFields = 'id,request_id,hotel_name,contact_name,email,website_url,source,notes,status,created_at,sales_record,sales_version,sales_stage,request_type,intake:dashboard_intake';

function failed(error: unknown) {
  if (error instanceof RequestError) return jsonResponse({ error: error.message }, error.status);
  return jsonResponse({ error: 'Dashboard belum dapat digunakan. Periksa koneksi dan SQL 08-dashboard-review.sql.' }, 503);
}

async function selectedCampaign(db: ReturnType<typeof serviceClient>, value: unknown) {
  if (value === '') return '';
  const id = campaignId(value);
  const { data, error } = await db.from('wuus_email_campaigns').select('id').eq('id', id).maybeSingle();
  if (error) throw new Error('Campaign lookup unavailable');
  if (!data) throw new RequestError('Pilih kampanye email yang tersedia.');
  return id;
}

export async function GET(request: Request) {
  try {
    await requireOwner(request);
    const params = new URL(request.url).searchParams;
    const { page, term, from, to, oldestFirst } = adminListParams(params);
    const db = serviceClient();
    const id = params.get('id');
    if (id !== null) {
      if (!/^\d{1,19}$/.test(id)) throw new RequestError('ID klien tidak valid.');
      const { data, error } = await db.from('hospitality_inquiries').select(writeFields).eq('id', id).maybeSingle();
      if (error) throw new Error('Client unavailable');
      if (!data) throw new RequestError('Kontak tidak ditemukan.', 404);
      return jsonResponse({ client: data });
    }
    const view = params.get('view') ?? 'clients';
    if (view === 'campaign-options') {
      const { data, error } = await db.from('wuus_email_campaigns').select('id,content').order('updated_at', { ascending: false }).limit(100);
      if (error) throw new Error('Campaign list unavailable');
      return jsonResponse({ campaigns: data.map(row => ({ id: row.id, name: row.content.name })) });
    }
    const status = params.get('status') ?? (view === 'inquiries' ? 'open' : 'all');
    const stage = params.get('stage');
    const query = db.from('wuus_dashboard_contacts').select(readFields, { count: 'exact' }).eq('is_test', params.get('test') === 'true');
    const campaign = params.get('campaign');
    if (campaign) query.eq('email_campaign_id', campaignId(campaign));
    if (view === 'inquiries') {
      if (!['open', 'scheduled', 'handled', 'all'].includes(status)) throw new RequestError('Filter permintaan tidak valid.');
      query.eq('is_website', true);
      if (status === 'open') query.eq('pipeline_stage', 'intake').lte('review_on', jakartaDate());
      if (status === 'scheduled') query.eq('pipeline_stage', 'intake').gt('review_on', jakartaDate());
      if (status === 'handled') query.neq('pipeline_stage', 'intake');
    }
    if (stage) {
      if (!Object.hasOwn(stages, stage)) throw new RequestError('Tahap tidak valid.');
      query.eq('pipeline_stage', stage);
    }
    if (term) query.ilike('search_text', contactSearchPattern(term));
    if (from) query.gte('created_at', from + 'T00:00:00+07:00');
    if (to) query.lte('created_at', to + 'T23:59:59.999999+07:00');
    if (params.get('followUp') === 'due') query.lte('follow_up_on', jakartaDate()).not('pipeline_stage', 'in', '(closed,completed)');
    if (status === 'scheduled' && view === 'inquiries') query.order('review_on');
    if (params.get('followUp') === 'due') query.order('follow_up_on');
    const { data, error, count } = await query.order('created_at', { ascending: oldestFirst }).order('id', { ascending: oldestFirst }).range(page * 50, page * 50 + 49);
    if (error || count === null) throw new Error('Read failed');
    return jsonResponse({ clients: data, count, hasMore: (page + 1) * 50 < count });
  } catch (error) { return failed(error); }
}

export async function POST(request: Request) {
  try {
    await requireOwner(request);
    const body = record(await readJson(request));
    const input = validateClient(body);
    const db = serviceClient();
    const campaign = body.campaignId === undefined ? undefined : await selectedCampaign(db, body.campaignId);
    if (input.email) {
      const duplicate = await db.from('hospitality_inquiries').select('id,request_id')
        .ilike('email', escapeLike(input.email)).eq('hotel_name', input.hotel_name).limit(2);
      if (duplicate.error) throw new Error('Duplicate check unavailable');
      if (duplicate.data.some(row => row.request_id !== input.request_id)) {
        throw new RequestError('Nama bisnis dan email ini sudah ada. Cari kontak tersebut sebelum menambahnya lagi.', 409);
      }
    }
    const row = campaign === undefined ? input : { ...input, sales_record: { ...input.sales_record, campaignId: campaign } };
    const { data, error } = await db.from('hospitality_inquiries').insert(row).select(writeFields).single();
    if (!error) return jsonResponse({ client: data }, 201);
    if (error.code !== '23505') throw new Error('Insert failed');
    const { data: saved, error: lookupError } = await db.from('hospitality_inquiries').select(writeFields)
      .eq('request_id', input.request_id).eq('source', 'manual').maybeSingle();
    if (lookupError) throw new Error('Lookup failed');
    if (saved && saved.hotel_name === input.hotel_name && saved.contact_name === input.contact_name && saved.email === input.email && saved.notes === input.notes &&
      (saved.sales_record?.campaignId ?? '') === (campaign ?? '') &&
      Object.entries(input.sales_record.contact).every(([key, value]) => (saved.sales_record?.contact?.[key] ?? '') === value)) {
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
      .select(writeFields).eq('id', id).eq('sales_version', version).maybeSingle();
    if (readError) throw new Error('Read failed');
    if (!current) throw new RequestError('Catatan telah berubah. Salin perubahan Anda sebelum memuat ulang.', 409);
    const client = current as unknown as Client;
    if (body.action === 'closeInquiry' || body.action === 'deferInquiry') {
      if (client.source === 'manual' || client.source === 'chat' || clientStage(client) !== 'intake' || client.sales_record.workflow) {
        throw new RequestError('Hanya permintaan yang belum ditinjau dapat diubah dari antrean ini.', 409);
      }
    }
    const reviewOn = body.action === 'deferInquiry' ? dashboardDate(body.reviewOn) : '';
    if (body.action === 'deferInquiry' && body.reviewOn === undefined) throw new RequestError('Isi tanggal tinjauan atau pilih kembali ke antrean.');
    if (reviewOn && reviewOn <= jakartaDate()) throw new RequestError('Pilih tanggal tinjauan setelah hari ini.');
    const { stage, sales }: { stage: Client['sales_stage']; sales: Client['sales_record'] } = body.action === 'closeInquiry'
      ? { stage: 'closed', sales: { ...client.sales_record, reviewOn: '' } }
      : body.action === 'deferInquiry'
      ? { stage: 'intake', sales: { ...client.sales_record, reviewOn } }
      : body.action === 'reviewInquiry'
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
    const details = body.action === undefined ? {
      ...(body.contact === undefined ? {} : { contact: validateContact(record(body.contact)) }),
      ...(body.followUpOn === undefined ? {} : { followUpOn: dashboardDate(body.followUpOn) }),
      ...(typeof body.isTest === 'boolean' ? { isTest: body.isTest } : {}),
      ...(body.campaignId === undefined ? {} : { campaignId: await selectedCampaign(db, body.campaignId) }),
    } : {};
    const identity = body.action === undefined && body.identity !== undefined ? validateContactIdentity(record(body.identity)) : {};
    const action = body.action === 'closeInquiry' ? 'Permintaan ditutup'
      : body.action === 'deferInquiry' ? reviewOn ? 'Tinjauan dijadwalkan untuk ' + reviewOn : 'Permintaan dikembalikan ke antrean'
      : body.action === 'reviewInquiry' ? 'Diskusi SPIN dimulai'
      : body.action !== undefined ? DOCUMENT_ACTIONS[body.action as DocumentAction]
      : details.isTest !== undefined && Boolean(client.sales_record.isTest) !== details.isTest
        ? details.isTest ? 'Ditandai sebagai data uji' : 'Dipulihkan ke daftar kontak'
        : details.followUpOn !== undefined && (client.sales_record.followUpOn ?? '') !== details.followUpOn
          ? details.followUpOn ? 'Tindak lanjut dijadwalkan' : 'Tanggal tindak lanjut dihapus'
          : 'Catatan kontak diperbarui';
    const history = client.sales_record.activity ?? [];
    const activity = [...history.slice(-49), { at: new Date().toISOString(), action, stage }];
    const { data, error } = await db.from('hospitality_inquiries')
      .update({ sales_record: { ...client.sales_record, ...sales, ...details, activity }, sales_version: version + 1, sales_stage: stage,
        ...identity,
        ...(body.action === 'closeInquiry' ? { status: 'archived' } : {}),
      })
      .eq('id', id).eq('sales_version', version).select(writeFields).maybeSingle();
    if (error) throw new Error('Write failed');
    if (!data) throw new RequestError('Catatan telah berubah. Salin perubahan Anda sebelum memuat ulang.', 409);
    return jsonResponse({ client: data });
  } catch (error) { return failed(error); }
}
