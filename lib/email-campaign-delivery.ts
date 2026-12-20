import 'server-only';
import { createHash } from 'node:crypto';
import { RequestError } from './inquiry';
import { campaignIdPattern, renderCampaign, renderCampaignText, unsubscribePlaceholder, validateCampaignContent, type CampaignContent, type CampaignCopy, type CampaignDeliverySummary } from './email-campaign';
import { ProviderError, resend } from './email-campaign-server';
import type { serviceClient } from './inquiry-server';

type Db = ReturnType<typeof serviceClient>;
type Delivery = { id: string; email: string; unsubscribe_token: string };
type ProviderPage = { data: { id: string; email: string; unsubscribed?: boolean }[]; has_more: boolean };

export function directCampaignPayload(content: CampaignContent, from: string, address: string, id?: string, copy: CampaignCopy = 'current') {
  const validated = validateCampaignContent(content);
  const destination = new URL(validated.destination);
  if (id && destination.pathname.replace(/\/$/, '') === '/inquiries') {
    destination.searchParams.set('utm_source', 'wuus');
    destination.searchParams.set('utm_medium', 'email');
    destination.searchParams.set('utm_campaign', id);
    validated.destination = destination.href;
  }
  return {
    from,
    reply_to: ['hallo@webuntukusaha.com'],
    subject: validated.subject,
    html: renderCampaign(validated, address, 'send', copy),
    text: renderCampaignText(validated, address, 'send', copy),
  };
}

export type DirectCampaignPayload = ReturnType<typeof directCampaignPayload>;

export function matchesDirectPayload(stored: DirectCampaignPayload, current: DirectCampaignPayload) {
  return stored.from === current.from && stored.subject === current.subject && stored.html === current.html
    && stored.text === current.text && stored.reply_to?.[0] === current.reply_to[0];
}

async function providerBlocks(key: string, recipients?: ReadonlySet<string>) {
  const blocked = new Set<string>();
  const signal = AbortSignal.timeout(17_000);
  for (const endpoint of ['/contacts', '/suppressions']) {
    let after = '';
    for (let page = 0; ; page++) {
      if (page === 50) throw new RequestError('Daftar blokir Resend terlalu besar untuk diperiksa dalam satu permintaan.', 503);
      const params = new URLSearchParams({ limit: '100' });
      if (after) params.set('after', after);
      const result = await resend<ProviderPage>(endpoint + '?' + params, key, undefined, undefined, signal);
      if (!Array.isArray(result?.data) || typeof result.has_more !== 'boolean') {
        throw new RequestError('Daftar berhenti berlangganan di Resend belum bisa diperiksa.', 503);
      }
      for (const entry of result.data) {
        if (typeof entry.email !== 'string' || (endpoint === '/contacts' && typeof entry.unsubscribed !== 'boolean')) {
          throw new RequestError('Status langganan di Resend belum bisa diperiksa.', 503);
        }
        const email = entry.email.trim().toLowerCase();
        if ((!recipients || recipients.has(email)) && (endpoint === '/suppressions' || entry.unsubscribed)) blocked.add(email);
      }
      if (!result.has_more) break;
      const cursor = result.data.at(-1)?.id;
      if (typeof cursor !== 'string' || !cursor || cursor === after) {
        throw new RequestError('Daftar berhenti berlangganan di Resend belum bisa diperiksa seluruhnya.', 503);
      }
      after = cursor;
      await new Promise(resolve => setTimeout(resolve, 550));
    }
  }
  return blocked;
}

export async function loadCampaignOptouts(db: Db, emails: string[]) {
  const { data, error } = await db.rpc('wuus_campaign_blocked_addresses', { p_emails: emails });
  if (error || !Array.isArray(data)) throw new RequestError('Daftar berhenti berlangganan WUUS belum bisa diperiksa.', 503);
  return data as string[];
}

export async function reviewDirectCampaign(db: Db, key: string, id: string, version: number, recipients: string[], payload: DirectCampaignPayload) {
  const [provider, local] = await Promise.all([providerBlocks(key, new Set(recipients)), loadCampaignOptouts(db, recipients)]);
  const blocked = new Set([...provider, ...local]);
  const eligible = recipients.filter(email => !blocked.has(email)).sort();
  return {
    recipients: eligible,
    count: eligible.length,
    excluded: recipients.length - eligible.length,
    fingerprint: createHash('sha256').update(JSON.stringify([id, version, eligible, payload])).digest('hex'),
  };
}

export async function directCampaignSummary(db: Db, id: string) {
  const { data, error } = await db.rpc('wuus_campaign_delivery_summary', { p_id: id });
  if (error || !data) throw new RequestError('Antrean belum tersedia. Periksa SQL 09 di Supabase WUUS.', 503);
  return data as CampaignDeliverySummary;
}

export async function processDirectCampaign(db: Db, key: string, campaignId: string, payload: DirectCampaignPayload) {
  // Read provider opt-outs before claiming. A provider or database read failure leaves the queue intact.
  const provider = await providerBlocks(key);
  const { data, error } = await db.rpc('wuus_claim_campaign_deliveries', { p_id: campaignId });
  if (error || !Array.isArray(data)) throw new RequestError('Antrean belum dapat diproses.', 503);
  const deliveries = data as Delivery[];
  const deadline = Date.now() + 29_000;

  async function save(delivery: Delivery, status: keyof CampaignDeliverySummary, providerId?: string) {
    const { error: saveError } = await db.from('wuus_campaign_deliveries')
      .update({ status, provider_email_id: providerId ?? null, updated_at: new Date().toISOString() })
      .eq('id', delivery.id).eq('status', 'processing');
    if (saveError) throw new RequestError('Hasil pengiriman belum bisa dicatat. Periksa antrean sebelum melanjutkan.', 503);
  }

  let deferred = false;
  for (const delivery of deliveries) {
    if (deferred || Date.now() >= deadline) {
      await save(delivery, 'queued');
      continue;
    }
    let blocked: boolean;
    try {
      blocked = provider.has(delivery.email) || (await loadCampaignOptouts(db, [delivery.email])).length > 0;
    } catch {
      deferred = true;
      await save(delivery, 'queued');
      continue;
    }
    if (blocked) {
      await save(delivery, 'blocked');
      continue;
    }

    const link = 'https://webuntukusaha.com/api/campaigns/unsubscribe/' + delivery.unsubscribe_token;
    let result: { id: string };
    try {
      result = await resend('/emails', key, {
        ...payload, to: [delivery.email],
        html: payload.html.replaceAll(unsubscribePlaceholder, link),
        text: payload.text.replaceAll(unsubscribePlaceholder, link),
        headers: { 'List-Unsubscribe': '<' + link + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      }, 'wuus-campaign/' + delivery.id, AbortSignal.timeout(4_000));
    } catch (cause) {
      if (cause instanceof ProviderError && [401, 403, 429].includes(cause.providerStatus ?? 0)) {
        deferred = true;
        await save(delivery, 'queued');
      } else {
        await save(delivery, cause instanceof ProviderError && cause.rejected ? 'failed' : 'uncertain');
      }
      continue;
    }
    if (typeof result?.id !== 'string' || !campaignIdPattern.test(result.id)) {
      await save(delivery, 'uncertain');
      continue;
    }
    await save(delivery, 'accepted', result.id);
  }
  return { summary: await directCampaignSummary(db, campaignId), deferred };
}
