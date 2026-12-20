import { jsonResponse, readJson, RequestError } from '@/lib/inquiry';
import { requireOwner, serviceClient } from '@/lib/inquiry-server';
import { record, str } from '@/lib/client-workspace';
import { inspectCampaignCsv, maxCampaignCsvBytes } from '@/lib/campaign-csv';
import { campaignId, campaignIdPattern, campaignReportLabels, renderCampaign, renderCampaignText, validateCampaignContent, type Campaign } from '@/lib/email-campaign';
import { buildProviderDraft, campaignConfig, loadCampaignAudience, matchesProviderDraft, ProviderError, resend, successfulBroadcastStates, type ProviderBroadcast } from '@/lib/email-campaign-server';
import { directCampaignPayload, directCampaignSummary, loadCampaignOptouts, matchesDirectPayload, processDirectCampaign, reviewDirectCampaign, type DirectCampaignPayload } from '@/lib/email-campaign-delivery';

export const runtime = 'nodejs';
export const maxDuration = 60;

const fields = 'id,content,status,version,provider_id,provider_status,recipient_count,csv_count,provider_import_id,updated_at';
const detailFields = fields + ',provider_segment_id,provider_from,provider_content,csv_recipients';
type Stored = Campaign & {
  provider_segment_id: string | null;
  provider_from: string | null;
  provider_content: ReturnType<typeof buildProviderDraft> | DirectCampaignPayload | null;
  csv_recipients: string[] | null;
};

function hasApprovedBroadcastContent(current: Stored, config: ReturnType<typeof campaignConfig>, id: string) {
  const { address, from } = config;
  const { provider_content: stored, provider_segment_id: segment } = current;
  if (!address || !from || !segment || !stored || current.provider_from !== from) return false;
  // Match already approved email content exactly, including the previous sign-off.
  return (['current', 'previous'] as const).some(copy => {
    const draft = buildProviderDraft(current.content, address, segment, from, id, copy);
    return stored.html === draft.html && stored.text === draft.text;
  });
}

function fail(error: unknown) {
  if (error instanceof RequestError) return jsonResponse({ error: error.message }, error.status);
  return jsonResponse({ error: 'Kampanye belum dapat diproses. Periksa sambungan dashboard dan SQL 07-email-campaigns.sql.' }, 503);
}

export async function GET(request: Request) {
  try {
    await requireOwner(request);
    const config = campaignConfig();
    const params = new URL(request.url).searchParams;
    const action = params.get('view');
    const db = serviceClient();
    if (action === 'sales') {
      const id = campaignId(params.get('id'));
      const { data, error } = await db.rpc('wuus_campaign_sales_summary', { p_id: id });
      if (error) throw new RequestError('Laporan kampanye belum tersedia. Periksa SQL 10 di Supabase WUUS.', 503);
      if (!data) throw new RequestError('Kampanye tidak ditemukan.', 404);
      return jsonResponse({ sales: data });
    }
    if (action === 'report') {
      if (!config.key) throw new RequestError('Sambungkan API Resend WUUS terlebih dahulu.', 503);
      const event = params.get('event') ?? '';
      const after = params.get('after');
      if (!Object.hasOwn(campaignReportLabels, event) || (after && !/^[a-zA-Z0-9_=-]{1,250}$/.test(after))) {
        throw new RequestError('Jenis laporan atau halaman tidak valid.');
      }
      const { data, error } = await db.from('wuus_email_campaigns').select('provider_id,status').eq('id', campaignId(params.get('id'))).maybeSingle();
      if (error) throw new Error('Campaign unavailable');
      if (!data?.provider_id || data.status !== 'submitted') throw new RequestError('Laporan tersedia setelah Resend menerima kampanye.', 409);
      const query = new URLSearchParams({ type: event, limit: '100' });
      if (after) query.set('after', after);
      const result = await resend<{ data: { id: string }[]; has_more: boolean }>(`/broadcasts/${data.provider_id}/recipients?${query}`, config.key);
      if (!Array.isArray(result?.data) || typeof result.has_more !== 'boolean') throw new ProviderError('Laporan Resend belum tersedia.', false);
      return jsonResponse({ count: result.data.length, hasMore: result.has_more, next: result.has_more ? result.data.at(-1)?.id ?? null : null });
    }
    if (action === 'csv') {
      const { data, error } = await db.from('wuus_email_campaigns').select('csv_recipients').eq('id', campaignId(params.get('id'))).maybeSingle();
      if (error) throw new Error('CSV unavailable');
      if (!data) throw new RequestError('Draf tidak ditemukan.', 404);
      return jsonResponse({ recipients: data.csv_recipients ?? [] });
    }
    if (action === 'audience') {
      if (!config.key) throw new RequestError('Sambungkan API Resend WUUS terlebih dahulu.', 503);
      const id = campaignId(params.get('id'));
      const { data, error } = await db.from('wuus_email_campaigns').select('provider_segment_id,csv_recipients,status,version,content').eq('id', id).maybeSingle();
      if (error) throw new Error('Audience unavailable');
      if (data?.status === 'draft' && !data.provider_segment_id && data.csv_recipients?.length) {
        if (!config.enabled || !config.from || !config.address) throw new RequestError('Pengiriman kampanye belum aktif.', 503);
        const payload = directCampaignPayload(data.content, config.from, config.address, id);
        return jsonResponse({ audience: await reviewDirectCampaign(db, config.key, id, data.version, data.csv_recipients, payload) });
      }
      if (!data?.provider_segment_id || data.status !== 'prepared') throw new RequestError('Siapkan kampanye di Resend terlebih dahulu.', 409);
      const audience = await loadCampaignAudience(config.key, data.provider_segment_id, data.csv_recipients ?? undefined);
      if ((await loadCampaignOptouts(db, audience.recipients)).length) {
        throw new RequestError('Ada penerima yang berhenti berlangganan di WUUS. Buat draf baru dari CSV agar daftar diperiksa kembali.', 409);
      }
      return jsonResponse({ audience });
    }
    if (action === 'delivery') {
      const id = campaignId(params.get('id'));
      const { data, error } = await db.from('wuus_email_campaigns').select('provider_status').eq('id', id).maybeSingle();
      if (error) throw new Error('Campaign unavailable');
      if (data?.provider_status !== 'direct') throw new RequestError('Antrean kampanye tidak ditemukan.', 404);
      if (params.get('details') === '1') {
        const receipts = await db.from('wuus_campaign_deliveries').select('email,status').eq('campaign_id', id).order('email').limit(1000);
        if (receipts.error) throw new RequestError('Status per penerima belum bisa dimuat.', 503);
        return jsonResponse({ receipts: receipts.data });
      }
      return jsonResponse({ delivery: await directCampaignSummary(db, id) });
    }
    const { data, error } = await db.from('wuus_email_campaigns').select(fields).order('updated_at', { ascending: false }).limit(50);
    if (error) throw new Error('Campaign list unavailable');
    return jsonResponse({
      campaigns: data,
      setup: {
        connected: Boolean(config.key && config.from && config.address),
        testReady: Boolean(config.testKey && config.from && config.testTo),
        enabled: config.enabled,
        from: config.from ?? null,
        address: config.address ?? null,
      },
    });
  } catch (error) { return fail(error); }
}

export async function POST(request: Request) {
  try {
    const owner = await requireOwner(request);
    const input = record(await readJson(request, 2 * maxCampaignCsvBytes));
    const action = input.action;
    if (action === 'inspectCsv') return jsonResponse({ csv: inspectCampaignCsv(input.csv) });
    const id = campaignId(input.id);
    const version = input.version;
    if (!Number.isInteger(version) || typeof version !== 'number' || version < 0 || version >= 2147483647) throw new RequestError('Versi kampanye tidak valid.');
    const config = campaignConfig();
    const db = serviceClient();
    const changes = { actor_id: owner, updated_at: new Date().toISOString() };
    const { data: row, error: readError } = await db.from('wuus_email_campaigns').select(detailFields).eq('id', id).maybeSingle();
    if (readError) throw new Error('Campaign unavailable');
    const current = row as unknown as Stored | null;

    async function update(expected: number, next: Record<string, unknown>) {
      const { data, error } = await db.from('wuus_email_campaigns')
        .update({ ...changes, ...next, version: expected + 1 }).eq('id', id).eq('version', expected).select(fields).maybeSingle();
      if (error) throw new Error('Campaign update failed');
      if (!data) throw new RequestError('Kampanye telah berubah. Muat ulang untuk melihat status terbaru.', 409);
      return data;
    }

    if (action === 'save') {
      const content = validateCampaignContent(input.content);
      const csv = input.csv === undefined ? undefined : inspectCampaignCsv(input.csv);
      if (csv && !csv.recipients.length) throw new RequestError('CSV belum memuat alamat aktif yang valid.');
      const recipients = csv ? { csv_count: csv.recipients.length, csv_recipients: csv.recipients } : {};
      if (!current) {
        if (version !== 0) throw new RequestError('Muat ulang daftar kampanye.', 409);
        const { data, error } = await db.from('wuus_email_campaigns').insert({ id, content, ...changes, ...recipients }).select(fields).single();
        if (error?.code === '23505') throw new RequestError('Draf sudah dibuat. Muat ulang daftar kampanye.', 409);
        if (error) throw new Error('Cannot save campaign');
        return jsonResponse({ campaign: data }, 201);
      }
      if (current.status !== 'draft') throw new RequestError('Buat draf baru untuk mengubah kampanye yang sudah disiapkan.', 409);
      return jsonResponse({ campaign: await update(version, { content, ...recipients }) });
    }
    if (!current || current.version !== version) throw new RequestError('Muat ulang daftar untuk melihat kampanye terbaru.', 409);

    if (action === 'test') {
      if (!config.from || !config.testKey || !config.testTo) throw new RequestError('Pengirim dan alamat uji Owner belum siap.', 503);
      const content = validateCampaignContent(current.content);
      const provider = await resend<{ id: string }>('/emails', config.testKey, {
        from: config.from, to: [config.testTo], reply_to: ['hallo@webuntukusaha.com'],
        subject: '[UJI] ' + content.subject,
        html: renderCampaign(content, config.address ?? '', 'test'),
        ...(content.layout ? { text: renderCampaignText(content, config.address ?? '', 'test') } : {}),
      }, `wuus-campaign-test/${id}/${version}`);
      if (!provider?.id) throw new ProviderError('Permintaan uji belum terkonfirmasi.', false);
      return jsonResponse({ tested: true });
    }

    if (!config.key) throw new RequestError('Sambungkan API Resend milik WUUS.', 503);
    const key = config.key;
    if (action === 'sendDirect' || action === 'processDirect') {
      if (!config.enabled || !config.from || !config.address) throw new RequestError('Pengiriman kampanye belum aktif.', 503);
      let payload = directCampaignPayload(current.content, config.from, config.address, id);

      if (action === 'sendDirect') {
        if (current.status !== 'draft' || current.provider_segment_id || !current.csv_recipients?.length) {
          throw new RequestError('Simpan draf dengan CSV yang sudah diperiksa.', 409);
        }
        if (input.confirmation !== 'SEND_WUUS_SUBSCRIBERS' || input.consent !== true) {
          throw new RequestError('Konfirmasi izin penerima sebelum mengirim.');
        }
        const source = str(input.consentSource ?? '', 300, 'sumber persetujuan');
        if (!source) throw new RequestError('Catat sumber persetujuan penerima.');
        const audience = await reviewDirectCampaign(db, key, id, version, current.csv_recipients, payload);
        if (!audience.count || audience.count !== input.count || audience.fingerprint !== input.audienceFingerprint) {
          throw new RequestError('Daftar penerima atau isi email berubah. Tinjau kembali sebelum mengirim.', 409);
        }
        const queued = await db.rpc('wuus_queue_campaign', {
          p_id: id, p_version: version, p_owner: owner, p_recipients: audience.recipients,
          p_consent: { source, confirmedAt: changes.updated_at, owner, count: audience.count }, p_payload: payload,
        });
        if (queued.error) throw new RequestError('Antrean belum tersedia. Periksa SQL 09 di Supabase WUUS.', 503);
        if (!queued.data) throw new RequestError('Draf sudah berubah atau masuk antrean. Muat ulang kampanye.', 409);
      } else {
        if (current.status !== 'sending' || current.provider_status !== 'direct' || !current.provider_content) {
          throw new RequestError('Antrean ini tidak dapat diproses.', 409);
        }
        const stored = current.provider_content as DirectCampaignPayload;
        if (!matchesDirectPayload(stored, payload) &&
            !matchesDirectPayload(stored, directCampaignPayload(current.content, config.from, config.address, id, 'previous')) &&
            !matchesDirectPayload(stored, directCampaignPayload(current.content, config.from, config.address, undefined, 'previous'))) {
          throw new RequestError('Isi email atau konfigurasi pengirim berubah sejak disetujui. Periksa kampanye.', 409);
        }
        payload = stored;
      }

      let delivery;
      let deferred = false;
      try {
        const processed = await processDirectCampaign(db, key, id, payload);
        delivery = processed.summary;
        deferred = processed.deferred;
      } catch {
        delivery = await directCampaignSummary(db, id);
        deferred = true;
      }
      // Only finalize when all delivery rows have a recorded outcome. Concurrent requests may finish first.
      if (delivery.queued === 0 && delivery.processing === 0) {
        const { error } = await db.from('wuus_email_campaigns').update({
          status: 'submitted', csv_recipients: null, updated_at: new Date().toISOString(),
        }).eq('id', id).eq('status', 'sending').eq('provider_status', 'direct');
        if (error) throw new Error('Campaign completion unavailable');
      }
      const { data, error } = await db.from('wuus_email_campaigns').select(fields).eq('id', id).maybeSingle();
      if (error || !data) throw new Error('Campaign unavailable');
      return jsonResponse({ campaign: data, delivery, deferred });
    }
    if (action === 'refresh') {
      if (!current.provider_id) throw new RequestError('Periksa draf bernama sama di Resend. ID pengiriman belum tersimpan.', 409);
      const provider = await resend<ProviderBroadcast>('/broadcasts/' + current.provider_id, key);
      if (provider?.id !== current.provider_id || typeof provider.status !== 'string') throw new ProviderError('Status kampanye belum terkonfirmasi.', false);
      const status = successfulBroadcastStates.has(provider.status) ? 'submitted' : current.status;
      if (current.status === 'sending' && provider.status === 'draft') return jsonResponse({ refreshing: true });
      return jsonResponse({ campaign: await update(version, { status, provider_status: provider.status,
        ...(status === 'submitted' ? { csv_recipients: null } : {}),
      }) });
    }

    if (action === 'finishImport') {
      if (!config.enabled || !config.from || !config.address) throw new RequestError('Pengiriman kampanye belum aktif.', 503);
      if (current.status !== 'creating' || current.provider_status !== 'importing' || !current.provider_import_id ||
        !current.provider_segment_id || !current.csv_recipients?.length || !current.provider_content) {
        throw new RequestError('Impor ini belum dapat diperiksa.', 409);
      }
      const job = await resend<{ id: string; status: string; counts?: { failed?: number } }>('/contacts/imports/' + current.provider_import_id, key);
      if (job?.id !== current.provider_import_id || !['queued', 'in_progress', 'completed', 'failed'].includes(job.status)) {
        throw new ProviderError('Status impor CSV belum terkonfirmasi.', false);
      }
      if (job.status === 'queued' || job.status === 'in_progress') return jsonResponse({ importing: true });
      if (job.status === 'failed' || (job.counts?.failed ?? 0) > 0) throw new RequestError('Resend melaporkan alamat gagal diimpor. Periksa hasil impor dan buat draf baru dengan CSV yang sudah diperbaiki.', 409);
      const payload = current.provider_content;
      if (!('segment_id' in payload) || !hasApprovedBroadcastContent(current, config, id)) {
        throw new RequestError('Konfigurasi pengirim berubah. Buat draf baru.', 409);
      }
      const audience = await loadCampaignAudience(key, current.provider_segment_id, current.csv_recipients);
      if (!audience.count) throw new RequestError('Semua kontak dalam CSV sudah berhenti berlangganan di Resend.', 409);
      const claimed = await update(version, { provider_status: 'creating_broadcast' });
      try {
        const provider = await resend<{ id: string }>('/broadcasts', key, payload);
        if (!provider?.id || !campaignIdPattern.test(provider.id)) throw new ProviderError('Pembuatan draf di Resend belum terkonfirmasi.', false);
        return jsonResponse({ campaign: await update(claimed.version, { status: 'prepared', provider_id: provider.id, provider_status: 'draft' }) });
      } catch (error) {
        await update(claimed.version, error instanceof ProviderError && error.rejected
          ? { provider_status: 'importing' } : { status: 'uncertain' });
        throw error;
      }
    }

    if (action !== 'send') throw new RequestError('Tindakan kampanye tidak dikenal.');
    if (!config.enabled || !config.from || !config.address) throw new RequestError('Pengiriman kampanye belum aktif.', 503);
    if (current.status !== 'prepared' || !current.provider_id || !current.provider_content || !current.provider_segment_id) throw new RequestError('Siapkan draf Resend sebelum mengirim.', 409);
    if (!hasApprovedBroadcastContent(current, config, id)) throw new RequestError('Konfigurasi kampanye berubah. Buat draf baru.', 409);
    if (input.confirmation !== 'SEND_WUUS_SUBSCRIBERS') throw new RequestError('Konfirmasi izin penerima sebelum mengirim.');
    const provider = await resend<ProviderBroadcast>('/broadcasts/' + current.provider_id, key);
    if (provider?.id !== current.provider_id || !('segment_id' in current.provider_content) || !matchesProviderDraft(provider, current.provider_content)) {
      throw new RequestError('Draf Resend telah berubah atau sudah dikirim. Periksa riwayat sebelum melanjutkan.', 409);
    }
    const audience = await loadCampaignAudience(key, current.provider_segment_id, current.csv_recipients ?? undefined);
    if ((await loadCampaignOptouts(db, audience.recipients)).length) {
      throw new RequestError('Ada penerima yang berhenti berlangganan di WUUS. Buat draf baru dari CSV.', 409);
    }
    if (!audience.count || audience.fingerprint !== input.audienceFingerprint || audience.count !== input.count) {
      throw new RequestError('Daftar pelanggan berubah atau kosong. Perbarui penerima dan konfirmasi lagi.', 409);
    }
    const claimed = await update(version, { status: 'sending', recipient_count: audience.count });
    try {
      const accepted = await resend<{ id: string }>('/broadcasts/' + current.provider_id + '/send', key, {});
      if (accepted?.id !== current.provider_id) throw new ProviderError('Pengiriman blast belum terkonfirmasi.', false);
      return jsonResponse({ campaign: await update(claimed.version, { status: 'submitted', provider_status: 'accepted', csv_recipients: null }) });
    } catch (error) {
      await update(claimed.version, { status: error instanceof ProviderError && error.rejected ? 'prepared' : 'uncertain' });
      throw error;
    }
  } catch (error) { return fail(error); }
}
