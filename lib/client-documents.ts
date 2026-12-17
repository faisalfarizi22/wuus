import { RequestError } from './inquiry';
import { documentFields, record, str, validateClientVersion, type Client, type SalesRecord, type Stage } from './client-workspace';

export const currencies = ['IDR', 'USD', 'EUR'] as const;
type Currency = (typeof currencies)[number];
export const DOCUMENT_ACTIONS = {
  saveProposal: 'Simpan draf proposal',
  approveProposal: 'Setujui proposal',
  reopenProposal: 'Revisi proposal',
  acceptProposal: 'Catat persetujuan klien',
  signSkp: 'Catat SKP ditandatangani',
  issueDeposit: 'Catat invoice uang muka',
  payDeposit: 'Konfirmasi uang muka diterima',
  signBap: 'Catat BAP ditandatangani',
  issueFinal: 'Catat invoice pelunasan',
  payFinal: 'Konfirmasi pelunasan diterima',
} as const;
export type DocumentAction = keyof typeof DOCUMENT_ACTIONS;

type ProposalInput = {
  ref: string;
  title: string;
  context: string;
  scope: string;
  exclusions: string;
  schedule: string;
  currency: Currency;
  total: string;
};
export type Proposal = ProposalInput & { revision: number };
type Approval = { proposal: Proposal; at: string; ownerId: string };
type Signoff = { ref: string; on: string; notes: string };
type Invoice = Signoff & { due: string };

export type ProjectDocuments = {
  proposal?: Proposal;
  approvals?: Approval[];
  acceptance?: Signoff;
  skp?: Signoff;
  depositInvoice?: Invoice;
  depositPayment?: Signoff;
  bap?: Signoff;
  finalInvoice?: Invoice;
  finalPayment?: Signoff;
};

export function currentApproval(documents: ProjectDocuments) {
  const latest = documents.approvals?.at(-1);
  return latest && latest.proposal.revision === documents.proposal?.revision ? latest : undefined;
}

export function jakartaDate(now = new Date()) {
  return new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function documentAction(documents: ProjectDocuments): DocumentAction | undefined {
  if (!documents.proposal) return 'saveProposal';
  if (!currentApproval(documents)) return 'approveProposal';
  if (!documents.acceptance) return 'acceptProposal';
  if (!documents.skp) return 'signSkp';
  if (!documents.depositInvoice) return 'issueDeposit';
  if (!documents.depositPayment) return 'payDeposit';
  if (!documents.bap) return 'signBap';
  if (!documents.finalInvoice) return 'issueFinal';
  if (!documents.finalPayment) return 'payFinal';
}

export function hasLegacyMilestones(sales: Partial<SalesRecord>) {
  return Object.keys(documentFields).some(key => key !== 'proposalRef' && Boolean(sales[key as keyof typeof documentFields]));
}

function required(value: unknown, max: number, label: string) {
  const result = str(value, max, label);
  if (!result) throw new RequestError(`Isi ${label}.`);
  return result;
}

function amount(total: string, currency: Currency) {
  const decimal = currency === 'IDR' ? /^\d{1,12}$/ : /^\d{1,10}(?:\.\d{1,2})?$/;
  if (!decimal.test(total)) throw new RequestError('Isi nilai proyek tanpa pemisah ribuan. Gunakan titik untuk desimal USD atau EUR.');
  const [whole, fraction = ''] = total.split('.');
  const minor = currency === 'IDR' ? Number(whole) : Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (minor < 2) throw new RequestError('Nilai proyek harus cukup untuk uang muka dan pelunasan.');
  return minor;
}

export function projectAmounts(proposal: Pick<Proposal, 'total' | 'currency'>) {
  const total = amount(proposal.total, proposal.currency);
  const deposit = Math.ceil(total / 2);
  const divisor = proposal.currency === 'IDR' ? 1 : 100;
  const format = (minor: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: proposal.currency }).format(minor / divisor);
  return { total: format(total), deposit: format(deposit), final: format(total - deposit) };
}

function validateProposal(raw: Record<string, unknown>, revision: number): Proposal {
  const currency = raw.currency as Currency;
  if (!currencies.includes(currency)) throw new RequestError('Pilih mata uang.');
  const total = str(raw.total, 13, 'nilai proyek');
  if (total) amount(total, currency);
  return {
    ref: str(raw.ref, 100, 'nomor proposal'),
    title: required(raw.title, 180, 'judul proposal'),
    context: required(raw.context, 7500, 'ringkasan kebutuhan'),
    scope: str(raw.scope, 3000, 'lingkup pekerjaan'),
    exclusions: str(raw.exclusions, 1200, 'batasan dan biaya terpisah'),
    schedule: str(raw.schedule, 1500, 'perkiraan jadwal'),
    currency, total, revision,
  };
}

export function proposalReady(proposal: Proposal) {
  return Boolean(proposal.ref && proposal.title && proposal.context && proposal.scope && proposal.schedule && proposal.total);
}

function parseDate(value: unknown, label: string) {
  const result = required(value, 10, label);
  const date = new Date(result + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== result) {
    throw new RequestError(`Periksa ${label}.`);
  }
  return result;
}

function signoff(raw: Record<string, unknown>, earliest: string, today: string): Signoff {
  const on = parseDate(raw.on, 'tanggal pencatatan');
  if (on < earliest || on > today) throw new RequestError('Tanggal harus sesuai urutan dokumen dan sudah terjadi.');
  return {
    ref: required(raw.ref, 180, 'nomor atau referensi bukti'),
    on,
    notes: str(raw.notes, 3000, 'isi dokumen atau catatan'),
  };
}

function invoice(raw: Record<string, unknown>, earliest: string, today: string): Invoice {
  const entry = signoff(raw, earliest, today);
  const due = parseDate(raw.due, 'tanggal jatuh tempo');
  if (due < entry.on) throw new RequestError('Jatuh tempo harus pada atau setelah tanggal invoice.');
  return { ...entry, due };
}

export function validateDocumentCommand(value: unknown) {
  const input = record(value);
  const target = validateClientVersion(input);
  if (typeof input.action !== 'string' || !Object.hasOwn(DOCUMENT_ACTIONS, input.action)) {
    throw new RequestError('Tindakan dokumen tidak valid.');
  }
  return { ...target, action: input.action as DocumentAction, data: record(input.data ?? {}) };
}

export function applyDocumentCommand(client: Client, command: ReturnType<typeof validateDocumentCommand>, ownerId: string, now = new Date()) {
  const { action, data } = command;
  const documents = { ...client.sales_record.workflow };
  if (!documents.proposal && hasLegacyMilestones(client.sales_record)) {
    throw new RequestError('Proyek ini sudah memiliki riwayat dokumen. Lanjutkan pencatatan melalui dokumen sebelumnya.');
  }

  const next = documentAction(documents);
  const canEdit = action === 'saveProposal' && next === 'approveProposal';
  const canReopen = action === 'reopenProposal' && next === 'acceptProposal';
  if (action !== next && !canEdit && !canReopen) {
    throw new RequestError('Selesaikan langkah dokumen sebelumnya terlebih dahulu.', 409);
  }

  const today = jakartaDate(now);
  let stage: Stage = client.sales_stage ?? 'discovery';
  switch (action) {
    case 'saveProposal':
      documents.proposal = validateProposal(data, (documents.proposal?.revision ?? 0) + 1);
      stage = 'proposal';
      break;
    case 'approveProposal':
      if (!proposalReady(documents.proposal!)) throw new RequestError('Lengkapi nomor proposal, kebutuhan, lingkup, jadwal, dan nilai proyek sebelum menyetujui.');
      documents.approvals = [...(documents.approvals ?? []), { proposal: documents.proposal!, at: now.toISOString(), ownerId }];
      break;
    case 'reopenProposal':
      documents.proposal = { ...documents.proposal!, revision: documents.proposal!.revision + 1 };
      break;
    case 'acceptProposal':
      documents.acceptance = signoff(data, jakartaDate(new Date(currentApproval(documents)!.at)), today);
      stage = 'agreed';
      break;
    case 'signSkp':
      documents.skp = signoff(data, documents.acceptance!.on, today);
      break;
    case 'issueDeposit':
      documents.depositInvoice = invoice(data, documents.skp!.on, today);
      break;
    case 'payDeposit':
      documents.depositPayment = signoff(data, documents.depositInvoice!.on, today);
      stage = 'delivery';
      break;
    case 'signBap':
      documents.bap = signoff(data, documents.depositPayment!.on, today);
      stage = 'handover';
      break;
    case 'issueFinal':
      documents.finalInvoice = invoice(data, documents.bap!.on, today);
      if (documents.finalInvoice.ref.toLowerCase() === documents.depositInvoice!.ref.toLowerCase()) {
        throw new RequestError('Gunakan nomor yang berbeda untuk invoice pelunasan.');
      }
      break;
    case 'payFinal':
      documents.finalPayment = signoff(data, documents.finalInvoice!.on, today);
      stage = 'completed';
      break;
  }

  return {
    stage,
    sales: {
      ...client.sales_record,
      workflow: documents,
      proposalRef: documents.proposal!.ref,
      skpSignedOn: documents.skp?.on ?? '',
      dpInvoiceRef: documents.depositInvoice?.ref ?? '',
      dpPaidOn: documents.depositPayment?.on ?? '',
      bapSignedOn: documents.bap?.on ?? '',
      finalInvoiceRef: documents.finalInvoice?.ref ?? '',
      finalPaidOn: documents.finalPayment?.on ?? '',
    },
  };
}

export function proposalContext(client: Client) {
  const intake = client.intake?.mode === 'solution' ? client.intake : undefined;
  const notes = client.sales_record;
  const context = [
    ['Kondisi saat ini', notes.situation || intake?.situation],
    ['Kendala utama', notes.problem || intake?.problem],
    ['Dampak', notes.implication || intake?.impact],
    ['Hasil yang diharapkan', notes.need || intake?.goal],
  ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join('\n\n');
  return context || (client.intake?.mode === 'quote' ? client.intake.message : '');
}
