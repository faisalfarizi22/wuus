'use client';

import { useState, type FormEvent } from 'react';
import {
  currencies, currentApproval, documentAction, DOCUMENT_ACTIONS, jakartaDate, projectAmounts, proposalContext, proposalReady,
  type DocumentAction, type ProjectDocuments, type Proposal,
} from '@/lib/client-documents';
import type { Client } from '@/lib/client-workspace';
import s from './clients.module.css';

const proposalFields = [
  { key: 'ref', label: 'Nomor proposal', max: 100 },
  { key: 'title', label: 'Judul proposal', max: 180 },
  { key: 'context', label: 'Ringkasan kebutuhan', max: 7500, rows: 5 },
  { key: 'scope', label: 'Lingkup pekerjaan', max: 3000, rows: 4 },
  { key: 'exclusions', label: 'Batasan dan biaya terpisah', max: 1200, rows: 2 },
  { key: 'schedule', label: 'Perkiraan jadwal', max: 1500, rows: 2 },
] as const;

const documentSteps = [
  ['skp', 'signSkp', 'SKP', 'Nomor SKP', 'Tanggal tanda tangan'],
  ['depositInvoice', 'issueDeposit', 'Invoice uang muka', 'Nomor invoice', 'Tanggal invoice'],
  ['depositPayment', 'payDeposit', 'Uang muka diterima', 'Referensi bukti transfer', 'Tanggal dana diterima'],
  ['bap', 'signBap', 'BAP', 'Nomor BAP', 'Tanggal tanda tangan'],
  ['finalInvoice', 'issueFinal', 'Invoice pelunasan', 'Nomor invoice', 'Tanggal invoice'],
  ['finalPayment', 'payFinal', 'Pelunasan diterima', 'Referensi bukti transfer', 'Tanggal dana diterima'],
] as const;
type Step = (typeof documentSteps)[number];
type Save = (action: DocumentAction, data?: object) => Promise<Client | undefined>;

function downloadDocument(title: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = title.replace(/[^a-z0-9_-]+/gi, '-') + '.txt';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function proposalText(client: Client, proposal: Proposal, approved: boolean) {
  const amounts = proposal.total ? projectAmounts(proposal) : undefined;
  return [
    approved ? 'PROPOSAL WUUS' : 'DRAF PROPOSAL WUUS',
    `${proposal.ref} · Versi ${proposal.revision}`,
    `Untuk ${client.hotel_name} (${client.contact_name})`,
    proposal.title,
    `Ringkasan kebutuhan\n${proposal.context}`,
    `Lingkup pekerjaan\n${proposal.scope}`,
    proposal.exclusions && `Batasan dan biaya terpisah\n${proposal.exclusions}`,
    `Perkiraan jadwal\n${proposal.schedule}`,
    amounts && `Nilai proyek ${amounts.total}\nUang muka ${amounts.deposit}\nPelunasan ${amounts.final}`,
  ].filter(Boolean).join('\n\n');
}

function ProposalEditor({ client, proposal, canApprove, busy, onSave }: {
  client: Client; proposal?: Proposal; canApprove: boolean; busy: boolean; onSave: Save;
}) {
  const [initial, setInitial] = useState(() => proposal ?? {
    ref: client.sales_record.proposalRef ?? '',
    title: `Proposal untuk ${client.hotel_name}`.slice(0, 180),
    context: '', scope: '', exclusions: '', schedule: '', total: '', currency: 'IDR',
  });
  const [input, setInput] = useState(initial);
  const dirty = JSON.stringify(input) !== JSON.stringify(initial);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await onSave('saveProposal', input);
    const saved = result?.sales_record.workflow?.proposal;
    if (saved) {
      setInitial(saved);
      setInput(saved);
    }
  }

  return <form onSubmit={save}>
    <fieldset disabled={busy}>
      <div className={s.docActions}>
        <button type="button" onClick={() => setInput(previous => ({
          ...previous, context: proposalContext(client) || previous.context,
          scope: previous.scope || client.sales_record.strategy || '',
        }))}>Isi dari catatan SPIN tersimpan</button>
      </div>
      <div className={s.fields}>
        {proposalFields.map(field => <label key={field.key}>{field.label}
          {'rows' in field
            ? <textarea rows={field.rows} maxLength={field.max} required={field.key === 'context'} value={input[field.key]} onChange={event => setInput({ ...input, [field.key]: event.target.value })} />
            : <input maxLength={field.max} required={field.key === 'title'} value={input[field.key]} onChange={event => setInput({ ...input, [field.key]: event.target.value })} />}
        </label>)}
        <label>Mata uang<select value={input.currency} onChange={event => setInput({ ...input, currency: event.target.value })}>
          {currencies.map(currency => <option key={currency}>{currency}</option>)}
        </select></label>
        <label>Nilai proyek<input inputMode="decimal" placeholder="Contoh 1199000" maxLength={13} value={input.total} onChange={event => setInput({ ...input, total: event.target.value })} /></label>
      </div>
      <div className={s.docActions}>
        <button type="submit" className={s.primary}>Simpan draf proposal</button>
        {proposal && <button type="button" disabled={dirty} onClick={() => downloadDocument('Draf-proposal-v' + proposal.revision, proposalText(client, proposal, false))}>Unduh draf tersimpan</button>}
        {proposal && <button type="button" disabled={dirty || !canApprove} onClick={() => void onSave('approveProposal')}>Setujui versi {proposal.revision}</button>}
      </div>
      {proposal && (dirty || !canApprove) && <p>Simpan perubahan dan lengkapi nomor, lingkup, jadwal, dan nilai proyek sebelum menyetujui.</p>}
    </fieldset>
  </form>;
}

function entryText(client: Client, docs: ProjectDocuments, title: string, entry: { ref: string; on: string; notes: string; due?: string }) {
  const proposal = docs.proposal!;
  const amounts = projectAmounts(proposal);
  const lines = [
    `${title.toUpperCase()} · WUUS`,
    `Klien: ${client.hotel_name} (${client.contact_name})`,
    `Proposal: ${proposal.ref} · Versi ${proposal.revision}`,
    `Proyek: ${proposal.title}`,
    `Referensi: ${entry.ref}`,
    `Tanggal: ${entry.on}`,
  ];
  if (entry.due) {
    lines.push(`Jatuh tempo: ${entry.due}`);
    lines.push(`Jumlah tagihan: ${title === 'Invoice uang muka' ? amounts.deposit : amounts.final}`);
  }
  if (title === 'SKP') lines.push(`Lingkup pekerjaan: ${proposal.scope}`, `Jadwal: ${proposal.schedule}`, `Nilai proyek: ${amounts.total}`);
  if (title === 'BAP') lines.push(`Lingkup pekerjaan yang ditinjau: ${proposal.scope}`);
  if (entry.notes) lines.push('', entry.notes);
  return lines.join('\n');
}

function draftDocumentText(client: Client, docs: ProjectDocuments, title: string, entry: { ref: string; on: string; notes: string; due?: string }) {
  const text = entryText(client, docs, title, entry);
  if (title === 'SKP' || title === 'BAP') {
    const subject = title === 'SKP'
      ? 'Rincian pekerjaan dan syarat pelaksanaan'
      : 'Hasil uji coba, penerimaan pekerjaan, dan catatan yang masih terbuka';
    return `DRAF\n${text}\n\n${subject}\n[Periksa dan lengkapi sebelum penandatanganan.]\n\nPerwakilan WUUS: __________\nPerwakilan klien: __________\nTanggal tanda tangan: __________`;
  }
  return `DRAF\n${text}\n\nIdentitas penagih dan penerima tagihan\n[Lengkapi identitas dan instruksi pembayaran yang sudah diverifikasi.]`;
}

function RecordDocument({ action, label, refLabel, dateLabel, busy, onSave, client, docs }: {
  action: DocumentAction; label: string; refLabel: string; dateLabel: string; busy: boolean;
  onSave: Save; client: Client; docs: ProjectDocuments;
}) {
  const [entry, setEntry] = useState({ ref: '', on: jakartaDate(), due: '', notes: '' });
  const invoice = action === 'issueDeposit' || action === 'issueFinal';
  const canDownload = invoice || action === 'signSkp' || action === 'signBap';
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave(action, entry);
  }

  return <form onSubmit={save}>
    <fieldset disabled={busy}>
      {invoice && <p>Jumlah tagihan <strong>{projectAmounts(docs.proposal!)[action === 'issueDeposit' ? 'deposit' : 'final']}</strong></p>}
      <div className={s.fields}>
        <label>{refLabel}<input required maxLength={180} value={entry.ref} onChange={event => setEntry({ ...entry, ref: event.target.value })} /></label>
        <label>{dateLabel}<input type="date" required max={jakartaDate()} value={entry.on} onChange={event => setEntry({ ...entry, on: event.target.value })} /></label>
        {invoice && <label>Jatuh tempo<input type="date" required min={entry.on} value={entry.due} onChange={event => setEntry({ ...entry, due: event.target.value })} /></label>}
        <label>{canDownload ? 'Isi tambahan dan keterangan dokumen' : 'Catatan (opsional)'}
          <textarea rows={2} maxLength={3000} value={entry.notes} onChange={event => setEntry({ ...entry, notes: event.target.value })} />
        </label>
      </div>
      <div className={s.docActions}>
        <button type="submit" className={s.primary}>{DOCUMENT_ACTIONS[action]}</button>
        {canDownload && <button type="button" onClick={() => downloadDocument('Draf-' + label, draftDocumentText(client, docs, label, entry))}>Unduh draf</button>}
      </div>
    </fieldset>
  </form>;
}

function RecordedStep({ client, docs, step, busy, onSave }: { client: Client; docs: ProjectDocuments; step: Step; busy: boolean; onSave: Save }) {
  const [key, action, label, refLabel, dateLabel] = step;
  const entry = docs[key];
  const active = documentAction(docs) === action;
  const downloadable = key === 'skp' || key === 'bap' || key === 'depositInvoice' || key === 'finalInvoice';

  return <li className={s.docStep} aria-current={active ? 'step' : undefined}>
    <h4>{label}</h4>
    {entry ? <>
      <p>{entry.ref} · {entry.on}{'due' in entry && <> · Jatuh tempo {entry.due}</>}</p>
      {'due' in entry && <p>{projectAmounts(docs.proposal!)[key === 'depositInvoice' ? 'deposit' : 'final']}</p>}
      {entry.notes && <p className={s.original}>{entry.notes}</p>}
        {downloadable && <button type="button" onClick={() => downloadDocument('Catatan-' + label + '-' + entry.ref, 'CATATAN INTERNAL\n' + entryText(client, docs, label, entry))}>Unduh catatan {label}</button>}
    </> : active
      ? <RecordDocument {...{ action, label, refLabel, dateLabel, busy, onSave, client, docs }} />
      : <p>Menunggu tahap sebelumnya.</p>}
  </li>;
}

export function ProjectDocumentEditor({ client, busy, onSave }: { client: Client; busy: boolean; onSave: Save }) {
  const docs = client.sales_record.workflow ?? {};
  const { proposal, acceptance } = docs;
  const approved = currentApproval(docs);
  return <details className={s.documents}>
    <summary>Proposal dan dokumen proyek</summary>
    <p>Unduh dokumen untuk dikirim manual. SKP mencatat kesepakatan pekerjaan. BAP mencatat penerimaan hasil pekerjaan oleh klien.</p>
    <ol className={s.docSteps}>
      <li className={s.docStep}>
        <h4>Proposal</h4>
        {approved && proposal ? <>
          <p>Versi {proposal.revision} disetujui Owner pada {jakartaDate(new Date(approved.at))}.</p>
          <div className={s.docActions}>
            <button type="button" onClick={() => downloadDocument(proposal.ref, proposalText(client, proposal, true))}>Unduh proposal</button>
            {!acceptance && <button type="button" disabled={busy} onClick={() => void onSave('reopenProposal')}>Buat revisi</button>}
          </div>
        </> : <ProposalEditor key={proposal?.revision ? 'editing' : 'new'} {...{ client, proposal, busy, onSave }} canApprove={Boolean(proposal && proposalReady(proposal))} />}
        {(docs.approvals?.length ?? 0) > (approved ? 1 : 0) && <details>
          <summary>Riwayat proposal yang disetujui</summary>
          <ul>{docs.approvals?.filter(item => item !== approved).map(item => <li key={item.proposal.revision}>
            <button type="button" onClick={() => downloadDocument(item.proposal.ref + '-v' + item.proposal.revision, proposalText(client, item.proposal, true))}>
              Unduh versi {item.proposal.revision} · {jakartaDate(new Date(item.at))}
            </button>
          </li>)}</ul>
        </details>}
      </li>
      <li className={s.docStep}>
        <h4>Persetujuan klien</h4>
        {acceptance ? <>
          <p>{acceptance.ref} · {acceptance.on}</p>
          {acceptance.notes && <p className={s.original}>{acceptance.notes}</p>}
        </> : approved
          ? <RecordDocument action="acceptProposal" label="Persetujuan klien" refLabel="Referensi persetujuan tertulis" dateLabel="Tanggal persetujuan" {...{ busy, onSave, client, docs }} />
          : <p>Setujui proposal secara internal sebelum mencatat persetujuan tertulis dari klien.</p>}
      </li>
      {documentSteps.map(step => <RecordedStep key={step[0]} {...{ client, docs, step, busy, onSave }} />)}
    </ol>
  </details>;
}
