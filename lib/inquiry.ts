export const INQUIRY_STATUSES = ['new', 'audit_prepared', 'review_sent', 'won', 'archived'] as const;
export const CONSENT_VERSION = '2026-10-07';
export const MAX_BODY_BYTES = 16_384;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
export const INTAKE_LABELS = {
  solution: 'Cari solusi',
  quote: 'Minta penawaran',
  general: 'Pertanyaan umum',
} as const;
export type IntakeMode = keyof typeof INTAKE_LABELS;

type PackageId = (typeof import('./umkm-offers').umkmOffers)[number]['id'];
const packageNames = {
  mulai: 'Plus',
  tumbuh: 'Pro',
  alur: 'Ultra',
  custom: 'Custom',
  enterprise: 'Enterprise',
} as const satisfies Record<PackageId, string>;
export type IntakeDetails = { whatsapp: string; budget?: string; attribution?: { source?: string; medium?: string; campaign?: string } } & (
  | { mode: 'solution'; situation: string; problem: string; impact: string; goal: string }
  | { mode: 'quote'; packageId: PackageId; message: string }
  | { mode: 'general'; message: string }
);

export type InquiryInput = {
  requestId: string;
  hotelName: string;
  websiteUrl: string;
  contactName: string;
  email: string;
  notes: string;
  requestType: 'review' | 'proposal' | 'solution' | 'general';
  source: 'hospitality' | 'review' | 'umkm';
  consent: true;
  intake?: IntakeDetails;
};

export class RequestError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new RequestError('Invalid request.');
  return value as Record<string, unknown>;
}

function field(value: unknown, label: string, max: number, required = true): string {
  if (typeof value !== 'string') throw new RequestError(`Please check ${label}.`);
  const result = value.trim();
  if ((required && !result) || result.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(result)) {
    throw new RequestError(`Please check ${label} (maximum ${max} characters).`);
  }
  return result;
}

function intakeField(value: unknown, label: string, max: number, required = true) {
  try { return field(value ?? '', label, max, required); }
  catch { throw new RequestError(`Periksa ${label}. Maksimal ${max} karakter.`); }
}

function validateIntake(input: Record<string, unknown>, requestId: string): InquiryInput {
  if (input.source !== 'umkm') throw new RequestError('Sumber permintaan tidak valid.');
  const details = object(input.intake);
  const email = intakeField(input.email, 'email', 254, false).toLowerCase();
  const phone = intakeField(details.whatsapp, 'nomor WhatsApp', 32, false);
  if (Boolean(email) === Boolean(phone)) throw new RequestError('Pilih satu kontak, email atau WhatsApp.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new RequestError('Masukkan alamat email yang valid.');
  const digits = phone.replace(/[ ().-]/g, '');
  const whatsapp = digits.replace(/^0(?=8)/, '62').replace(/^([1-9])/, '+$1');
  if (phone && !/^\+[1-9]\d{7,14}$/.test(whatsapp)) throw new RequestError('Masukkan nomor WhatsApp yang valid.');

  let intake: IntakeDetails;
  let requestType: InquiryInput['requestType'];
  let summary: string[];
  switch (details.mode) {
    case 'solution': {
      const situation = intakeField(details.situation, 'cara kerja saat ini', 500);
      const problem = intakeField(details.problem, 'kendala utama', 500);
      const impact = intakeField(details.impact, 'dampak kendala', 500, false);
      const goal = intakeField(details.goal, 'hasil yang diinginkan', 500);
      intake = { mode: 'solution', whatsapp, situation, problem, impact, goal };
      requestType = 'solution';
      summary = [`Cara kerja saat ini: ${situation}`, `Kendala utama: ${problem}`, impact && `Dampak: ${impact}`, `Hasil yang diinginkan: ${goal}`];
      break;
    }
    case 'quote': {
      const packageId = details.packageId;
      if (typeof packageId !== 'string' || !Object.hasOwn(packageNames, packageId)) throw new RequestError('Pilih paket yang tersedia.');
      const id = packageId as PackageId;
      const message = intakeField(details.message, 'ringkasan kebutuhan', 1200);
      intake = { mode: 'quote', whatsapp, packageId: id, message };
      requestType = 'proposal';
      summary = [`Paket: ${packageNames[id]}`, `Kebutuhan: ${message}`];
      break;
    }
    case 'general': {
      const message = intakeField(details.message, 'pertanyaan', 1200);
      intake = { mode: 'general', whatsapp, message };
      requestType = 'general';
      summary = [message];
      break;
    }
    default:
      throw new RequestError('Pilih jenis permintaan.');
  }

  const contactName = intakeField(input.contactName, 'nama Anda', 120);
  const hotelName = intakeField(input.hotelName, 'nama usaha', 160, false) || contactName;
  const budget = intakeField(details.budget ?? '', 'kisaran anggaran', 100, false);
  if (budget) intake.budget = budget;
  if (details.attribution !== undefined) {
    const tracking = object(details.attribution);
    const attribution = Object.fromEntries(['source', 'medium', 'campaign'].flatMap(key => {
      const value = intakeField(tracking[key] ?? '', 'sumber formulir', 100, false);
      return value ? [[key, value]] : [];
    }));
    if (Object.keys(attribution).length) intake.attribution = attribution;
  }
  const notes = [INTAKE_LABELS[intake.mode], whatsapp && `WhatsApp: ${whatsapp}`, ...summary, budget && `Kisaran anggaran: ${budget}`].filter(Boolean).join('\n');
  return { requestId, contactName, hotelName, websiteUrl: '', email, notes, requestType, source: 'umkm', consent: true, intake };
}

export function inquiryStoragePayload(input: InquiryInput) {
  return {
    hotel_name: input.hotelName, website_url: input.websiteUrl, contact_name: input.contactName,
    email: input.email, notes: input.notes, request_type: input.requestType,
    source: input.source, consent_version: CONSENT_VERSION,
    ...(input.intake ? { intake: input.intake } : {}),
  };
}

export function calculateCommissionEstimate(revenue: number, commission: number, shift: number) {
  const safeRevenue = Number.isFinite(revenue) ? Math.max(0, revenue) : 0;
  const safeCommission = Number.isFinite(commission) ? Math.max(0, Math.min(100, commission)) : 0;
  const safeShift = Number.isFinite(shift) ? Math.max(0, Math.min(100, shift)) : 0;
  const commissionAmount = safeRevenue * safeCommission / 100;
  return { commission: Math.round(commissionAmount), saving: Math.round(commissionAmount * safeShift / 100) };
}

export function validateInquiry(value: unknown): InquiryInput {
  const input = object(value);
  if (input.companyWebsite !== undefined && field(input.companyWebsite, 'form', 200, false)) {
    throw new RequestError('Unable to accept this request.');
  }
  if (input.consent !== true) {
    throw new RequestError(input.intake === undefined ? 'Please agree to the privacy statement.' : 'Setujui kebijakan privasi sebelum mengirim.');
  }
  const requestId = field(input.requestId, 'request ID', 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    throw new RequestError('Please refresh the page and try again.');
  }
  if (input.intake !== undefined) return validateIntake(input, requestId);
  const email = field(input.email, 'email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new RequestError('Please enter a valid email address.');
  const rawUrl = field(input.websiteUrl, 'hotel link', 2048);
  let websiteUrl: string;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(rawUrl) ? rawUrl : `https://${rawUrl}`);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || !url.hostname.includes('.')) throw new Error();
    websiteUrl = url.href;
  } catch { throw new RequestError('Please enter a valid website, listing, or social profile link.'); }
  if (input.requestType !== 'review' && input.requestType !== 'proposal') throw new RequestError('Please choose a valid request type.');
  if (input.source !== 'review' && input.source !== 'hospitality' && input.source !== 'umkm') throw new RequestError('Invalid request source.');
  return {
    requestId, email, websiteUrl,
    hotelName: field(input.hotelName, 'hotel name', 160),
    contactName: field(input.contactName, 'your name', 120),
    notes: field(input.notes ?? '', 'message', 3000, false),
    requestType: input.requestType, source: input.source, consent: true,
  };
}

export async function readJson(request: Request, maxBytes = MAX_BODY_BYTES): Promise<unknown> {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    throw new RequestError('Use application/json.', 415);
  }
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > maxBytes)) throw new RequestError('Request too large.', 413);
  if (!request.body) throw new RequestError('Request body required.');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new RequestError('Request too large.', 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const body = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body)); }
  catch { throw new RequestError('Invalid JSON.'); }
}

export function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export type SaveOutcome = 'saved' | 'duplicate' | 'conflict' | 'limited';
type Dependencies = {
  ready: () => boolean;
  originAllowed: (origin: string | null) => boolean;
  save: (input: InquiryInput, request: Request) => Promise<SaveOutcome>;
};

export function createInquiryHandler(dependencies: Dependencies) {
  return async (request: Request): Promise<Response> => {
    try {
      if (!dependencies.originAllowed(request.headers.get('origin'))) return jsonResponse({ error: 'Request origin not allowed.' }, 403);
      const input = validateInquiry(await readJson(request));
      if (!dependencies.ready()) return jsonResponse({ error: input.intake
        ? 'Formulir sedang tidak tersedia. Silakan hubungi WUUS lewat WhatsApp atau email.'
        : 'The form is temporarily unavailable. Please email WUUS directly.' }, 503);
      const result = await dependencies.save(input, request);
      if (result === 'limited') return jsonResponse({ error: input.intake
        ? 'Terlalu banyak pengiriman. Coba lagi dalam 15 menit atau hubungi WUUS langsung.'
        : 'Too many requests. Please wait 15 minutes or email WUUS directly.' }, 429, { 'Retry-After': '900' });
      if (result === 'conflict') return jsonResponse({ error: input.intake
        ? 'Isi permintaan berbeda dari pengiriman sebelumnya. Muat ulang halaman sebelum mengirim lagi.'
        : 'This request changed during a retry. Please refresh and submit again.' }, 409);
      return jsonResponse({ received: true, requestId: input.requestId }, result === 'saved' ? 201 : 200);
    } catch (error) {
      if (error instanceof RequestError) return jsonResponse({ error: error.message }, error.status);
      return jsonResponse({ error: 'Your request could not be saved. Please try again or email WUUS directly.' }, 503);
    }
  };
}

export function isOwner(userId: string | undefined, allowlist: string | undefined): boolean {
  return Boolean(userId && allowlist?.split(',').map(id => id.trim()).filter(Boolean).includes(userId));
}

export function createOwnerGuard(dependencies: {
  configured: boolean; allowlist: string | undefined;
  verify: (token: string) => Promise<string | undefined>;
}) {
  return async (request: Request) => {
    const header = request.headers.get('authorization');
    if (!header?.startsWith('Bearer ') || header.length > 8192 || header.length === 7) throw new RequestError('Please sign in.', 401);
    if (!dependencies.configured || !dependencies.allowlist?.trim()) throw new RequestError('Admin configuration required.', 503);
    const userId = await dependencies.verify(header.slice(7));
    if (!userId) throw new RequestError('Please sign in again.', 401);
    if (!isOwner(userId, dependencies.allowlist)) throw new RequestError('Access denied.', 403);
    return userId;
  };
}

export function validateStatusChange(value: unknown) {
  const input = object(value);
  const id = field(input.id, 'inquiry ID', 40);
  if (!/^\d+$/.test(id) && !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw new RequestError('Invalid inquiry ID.');
  if (!INQUIRY_STATUSES.includes(input.status as InquiryStatus)) throw new RequestError('Invalid inquiry status.');
  return { id, status: input.status as InquiryStatus };
}
