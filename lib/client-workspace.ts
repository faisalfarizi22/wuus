import { RequestError, type IntakeDetails } from './inquiry';
import type { ProjectDocuments } from './client-documents';

export const stages = {
  intake: 'Masuk',
  discovery: 'Diskusi SPIN',
  proposal: 'Proposal',
  agreed: 'Sepakat',
  delivery: 'Pengerjaan',
  handover: 'Serah terima',
  completed: 'Selesai',
  closed: 'Ditutup',
} as const;
export type Stage = keyof typeof stages;

export const noteFields = {
  situation: 'Situasi',
  problem: 'Masalah',
  implication: 'Dampak',
  need: 'Hasil yang diharapkan',
  strategy: 'Strategi penerapan',
  nextStep: 'Langkah berikutnya',
} as const;

export const documentFields = {
  proposalRef: 'Nomor atau catatan proposal',
  skpSignedOn: 'Tanggal SKP ditandatangani',
  dpInvoiceRef: 'Nomor invoice uang muka',
  dpPaidOn: 'Tanggal uang muka diterima',
  bapSignedOn: 'Tanggal BAP ditandatangani',
  finalInvoiceRef: 'Nomor invoice pelunasan',
  finalPaidOn: 'Tanggal pelunasan diterima',
} as const;

export type RecordField = keyof typeof noteFields | keyof typeof documentFields;
export type SalesRecord = Record<RecordField, string>;
type ContactDetails = { whatsapp: string; channel: string; service: string; budget: string };
type ContactActivity = { at: string; action: string; stage: Stage | null };
export const blankRecord = Object.fromEntries(
  [...Object.keys(noteFields), ...Object.keys(documentFields)].map(field => [field, '']),
) as SalesRecord;

export type Client = {
  id: number | string;
  request_id: string | null;
  hotel_name: string;
  contact_name: string;
  email: string;
  website_url: string;
  source: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  sales_record: Partial<SalesRecord> & {
    workflow?: ProjectDocuments; contact?: ContactDetails; followUpOn?: string; reviewOn?: string; isTest?: boolean; activity?: ContactActivity[]; campaignId?: string;
  };
  sales_version: number;
  sales_stage: Stage | null;
  intake: IntakeDetails | null;
  request_type?: string | null;
};

export function clientStage(client: Client): Stage {
  return client.sales_stage ?? (client.status === 'archived' ? 'closed' : 'intake');
}

export function clientEmailCampaign(client: Client) {
  if (client.sales_record.campaignId !== undefined) return client.sales_record.campaignId;
  const attribution = client.intake?.attribution;
  return attribution?.source === 'wuus' && attribution.medium === 'email' ? attribution.campaign ?? '' : '';
}

export function startInquiryReview(client: Client) {
  if (client.source === 'manual' || client.source === 'chat' || client.sales_record.workflow || clientStage(client) !== 'intake') {
    throw new RequestError('Permintaan ini sudah ditinjau.', 409);
  }
  const intake = client.intake?.mode === 'solution' ? client.intake : undefined;
  const sales = { ...client.sales_record, reviewOn: '' };
  if (intake) {
    sales.situation ||= intake.situation;
    sales.problem ||= intake.problem;
    sales.implication ||= intake.impact;
    sales.need ||= intake.goal;
  }
  return { stage: 'discovery' as const, sales };
}

export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new RequestError('Data tidak valid.');
  return value as Record<string, unknown>;
}

export function str(value: unknown, max: number, label: string) {
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) {
    throw new RequestError(`Periksa ${label}. Maksimal ${max} karakter.`);
  }
  return value.trim();
}

export function validateClient(value: unknown) {
  const input = record(value);
  const identity = validateContactIdentity(input);
  const notes = str(input.notes, 2500, 'catatan kontak');
  const requestId = str(input.requestId, 36, 'ID');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) throw new RequestError('ID tidak valid.');
  return { ...identity, notes, request_id: requestId, website_url: '', source: 'manual',
    sales_record: { contact: validateContact(input) },
  };
}

export function validateContactIdentity(input: Record<string, unknown>) {
  const name = str(input.name, 160, 'nama bisnis');
  const contact = str(input.contact, 120, 'nama kontak');
  const email = str(input.email, 254, 'email');
  if (!name || !contact) throw new RequestError('Isi nama bisnis dan nama kontak.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new RequestError('Periksa alamat email.');
  return { hotel_name: name, contact_name: contact, email };
}

export function validateContact(input: Record<string, unknown>): ContactDetails {
  const whatsapp = str(input.whatsapp ?? '', 32, 'WhatsApp').replace(/[ ().-]/g, '')
    .replace(/^0(?=8)/, '62').replace(/^([1-9])/, '+$1');
  if (whatsapp && !/^\+[1-9]\d{7,14}$/.test(whatsapp)) throw new RequestError('Masukkan nomor WhatsApp yang valid.');
  return {
    whatsapp,
    channel: str(input.channel ?? '', 100, 'asal kontak'),
    service: str(input.service ?? '', 160, 'layanan yang diminati'),
    budget: str(input.budget ?? '', 100, 'kisaran anggaran'),
  };
}

export function dashboardDate(value: unknown) {
  if (value === undefined || value === '') return '';
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new RequestError('Tanggal tidak valid.');
  const date = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new RequestError('Tanggal tidak valid.');
  return value;
}

export function contactHref(id: number | string) {
  return '/admin?client=' + encodeURIComponent(String(id));
}

export function validateClientVersion(input: Record<string, unknown>) {
  const id = str(input.id, 20, 'ID klien');
  if (!/^\d+$/.test(id)) throw new RequestError('ID klien tidak valid.');
  const version = input.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 0 || version >= 2147483647) throw new RequestError('Versi catatan tidak valid.');
  return { id, version };
}

export function validateSalesNotes(value: unknown) {
  const raw = record(value);
  return Object.fromEntries(Object.entries(noteFields).map(([key, label]) => [key, str(raw[key], 1500, label)])) as Pick<SalesRecord, keyof typeof noteFields>;
}

export function validateSalesUpdate(value: unknown) {
  const input = record(value);
  const { id, version } = validateClientVersion(input);
  if (typeof input.stage !== 'string' || !Object.hasOwn(stages, input.stage)) throw new RequestError('Pilih tahap yang tersedia.');
  const stage = input.stage as Stage;
  const raw = record(input.sales);
  const sales = { ...blankRecord };
  for (const key of Object.keys(sales) as RecordField[]) {
    const isDate = key.endsWith('On');
    sales[key] = str(raw[key], isDate ? 10 : key in documentFields ? 180 : 1500, key in documentFields ? documentFields[key as keyof typeof documentFields] : noteFields[key as keyof typeof noteFields]);
    if (isDate && sales[key]) {
      const date = new Date(sales[key] + 'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(sales[key]) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== sales[key]) throw new RequestError('Periksa tanggal dokumen dan pembayaran.');
    }
  }
  if (sales.dpInvoiceRef && !sales.skpSignedOn) throw new RequestError('Catat tanda tangan SKP sebelum invoice uang muka.');
  if (sales.dpPaidOn && (!sales.dpInvoiceRef || sales.dpPaidOn < sales.skpSignedOn)) throw new RequestError('Catat invoice uang muka dan periksa tanggal pembayaran.');
  if (sales.bapSignedOn && (!sales.dpPaidOn || sales.bapSignedOn < sales.dpPaidOn)) throw new RequestError('Catat uang muka sebelum BAP.');
  if (sales.finalInvoiceRef && !sales.bapSignedOn) throw new RequestError('Catat tanda tangan BAP sebelum invoice pelunasan.');
  if (sales.finalPaidOn && (!sales.finalInvoiceRef || sales.finalPaidOn < sales.bapSignedOn)) throw new RequestError('Catat invoice pelunasan dan periksa tanggal pembayaran.');
  if (['proposal', 'agreed', 'delivery', 'handover', 'completed'].includes(stage) && !sales.proposalRef) throw new RequestError('Isi referensi proposal.');
  if (['delivery', 'handover', 'completed'].includes(stage) && !sales.dpPaidOn) throw new RequestError('Catat SKP, invoice dan pembayaran uang muka sebelum tahap pengerjaan.');
  if (stage === 'completed' && !sales.finalPaidOn) throw new RequestError('Catat BAP, invoice, dan pelunasan sebelum menyelesaikan proyek.');
  return { id, version, stage, sales };
}
