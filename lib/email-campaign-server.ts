import 'server-only';
import { createHash } from 'node:crypto';
import { RequestError } from './inquiry';
import { campaignIdPattern, renderCampaign, renderCampaignText, validateCampaignContent, type CampaignContent } from './email-campaign';

const addressPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const senderPattern = /^[a-z0-9._+-]+@(?:[a-z0-9-]+\.)*webuntukusaha\.com$/i;

export function campaignConfig() {
  const existingKey = process.env.RESEND_API_Key?.trim() || process.env.RESEND_API_KEY?.trim();
  const key = process.env.WUUS_RESEND_BROADCAST_KEY?.trim() || existingKey;
  const from = process.env.WUUS_CAMPAIGN_FROM?.trim();
  const address = process.env.WUUS_CAMPAIGN_ADDRESS?.trim();
  const testTo = process.env.WUUS_OWNER_EMAIL?.trim();
  const testKey = existingKey || key;
  return {
    key,
    from: from && senderPattern.test(from) ? `WUUS <${from}>` : undefined,
    address: address && address.length <= 300 && !/[\r\n<>]/.test(address) ? address : undefined,
    testTo: testTo && addressPattern.test(testTo) ? testTo : undefined,
    testKey,
    enabled: process.env.WUUS_CAMPAIGN_SEND_ENABLED === 'true',
  };
}

export class ProviderError extends RequestError {
  constructor(message: string, readonly rejected: boolean) {
    super(message, rejected ? 422 : 502);
  }
}

export async function resend<T>(path: string, key: string, body?: object, idempotency?: string, signal = AbortSignal.timeout(7000)): Promise<T> {
  const multipart = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch('https://api.resend.com' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + key,
        ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}),
        ...(idempotency ? { 'Idempotency-Key': idempotency } : {}),
      },
      cache: 'no-store', signal,
      ...(body ? { body: multipart ? body : JSON.stringify(body) } : {}),
    });
  } catch { throw new ProviderError('Koneksi ke Resend belum terkonfirmasi. Periksa status sebelum mencoba lagi.', false); }
  if (!response.ok) {
    const rejected = [400, 401, 403, 404, 422, 429].includes(response.status);
    const message = response.status === 429 ? 'Batas permintaan Resend tercapai. Tunggu sebelum mencoba lagi.'
      : response.status === 401 || response.status === 403 ? 'Periksa izin API dan pengirim Resend untuk tim WUUS.'
      : rejected ? 'Resend menolak permintaan. Periksa domain, segmen, dan kuota di Resend.'
      : 'Hasil dari Resend belum terkonfirmasi. Periksa riwayat kampanye sebelum mencoba lagi.';
    throw new ProviderError(message, rejected);
  }
  return response.json().catch(() => { throw new ProviderError('Respons Resend belum terkonfirmasi.', false); }) as Promise<T>;
}

type ContactsPage = { data: { id: string; email: string; unsubscribed: boolean }[]; has_more: boolean };
export async function loadCampaignAudience(key: string, segment: string, expected?: string[]) {
  const contacts = new Map<string, boolean>();
  const signal = AbortSignal.timeout(32_000);
  let cursor = '';
  for (let page = 0; page < 10; page++) {
    const params = new URLSearchParams({ segment_id: segment, limit: '100' });
    if (cursor) params.set('after', cursor);
    const result = await resend<ContactsPage>('/contacts?' + params, key, undefined, undefined, signal);
    if (!Array.isArray(result?.data) || typeof result.has_more !== 'boolean') throw new ProviderError('Daftar penerima Resend belum dapat dibaca.', false);
    for (const contact of result.data) {
      if (typeof contact.email !== 'string' || !addressPattern.test(contact.email) || typeof contact.unsubscribed !== 'boolean') {
        throw new ProviderError('Ada alamat di Resend yang tidak dapat diperiksa.', false);
      }
      const email = contact.email.toLowerCase();
      contacts.set(email, Boolean(contacts.get(email)) || contact.unsubscribed);
    }
    if (!result.has_more) {
      const members = [...contacts.keys()].sort();
      if (expected && (expected.length !== members.length || expected.some((email, index) => email !== members[index]))) {
        throw new RequestError('Isi segmen Resend berbeda dari CSV. Periksa hasil impor sebelum mengirim.', 409);
      }
      const emails = members.filter(email => !contacts.get(email));
      return {
        count: emails.length,
        recipients: emails,
        fingerprint: createHash('sha256').update(JSON.stringify([segment, emails])).digest('hex'),
        excluded: members.length - emails.length,
      };
    }
    const next = result.data.at(-1)?.id;
    if (!next || next === cursor || !campaignIdPattern.test(next)) throw new ProviderError('Daftar penerima Resend belum dapat diperiksa seluruhnya.', false);
    cursor = next;
    // Leave room for other requests on the same Resend team while traversing pages.
    await new Promise(resolve => setTimeout(resolve, 550));
  }
  throw new RequestError('Segmen melebihi kapasitas pemeriksaan kampanye ini. Pilih segmen WUUS dengan maksimal 1.000 kontak.', 422);
}

export function startCampaignImport(key: string, segment: string, recipients: string[]) {
  const body = new FormData();
  // Only the email column is mapped. Existing opt-outs and profile fields stay intact.
  const csv = 'email\r\n' + recipients.map(email => '"' + email.replaceAll('"', '""') + '"').join('\r\n');
  body.set('file', new Blob([csv], { type: 'text/csv' }), 'wuus-recipients.csv');
  body.set('column_map', JSON.stringify({ email: 'email' }));
  body.set('on_conflict', 'upsert');
  body.set('segments', JSON.stringify([{ id: segment }]));
  return resend<{ id: string }>('/contacts/imports', key, body);
}

export function buildProviderDraft(content: CampaignContent, address: string, segment: string, from: string, id: string) {
  const validated = validateCampaignContent(content);
  return {
    name: `${validated.name} [WUUS ${id}]`, segment_id: segment,
    from, reply_to: ['hallo@webuntukusaha.com'],
    subject: validated.subject, preview_text: validated.preview,
    html: renderCampaign(validated, address),
    ...(validated.layout ? { text: renderCampaignText(validated, address) } : {}),
  };
}

type ProviderDraft = ReturnType<typeof buildProviderDraft>;
export type ProviderBroadcast = Partial<ProviderDraft> & { id: string; status: string; topic_id?: string | null };

export function matchesProviderDraft(current: ProviderBroadcast, original: ProviderDraft) {
  // The provider can serialize an absent preview as null.
  return current.name === original.name && current.status === 'draft'
    && current.segment_id === original.segment_id && current.from === original.from
    && current.subject === original.subject && (current.preview_text ?? '') === original.preview_text
    && current.html === original.html && (original.text === undefined || current.text === original.text) && !current.topic_id
    && Array.isArray(current.reply_to) && current.reply_to.length === 1 && current.reply_to[0] === original.reply_to[0];
}

export const successfulBroadcastStates = new Set(['queued', 'scheduled', 'sending', 'sent']);
