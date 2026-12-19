'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, ChevronDown, ClipboardList, Plus, RefreshCw, Users } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { blankRecord, clientStage, documentFields, noteFields, stages, type Client, type RecordField, type Stage } from '@/lib/client-workspace';
import { hasLegacyMilestones, type DocumentAction } from '@/lib/client-documents';
import { ProjectDocumentEditor } from './project-documents';
import s from './clients.module.css';

type ClientList = { clients: Client[]; totals: Partial<Record<Stage, number>>; count: number; hasMore: boolean };
const emptyList: ClientList = { clients: [], totals: {}, count: 0, hasMore: false };
const dateFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium' });

async function request(session: Session, method = 'GET', page = 0, body?: object, inquiryStatus?: string) {
  const params = new URLSearchParams({ page: String(page) });
  if (inquiryStatus) {
    params.set('view', 'inquiries');
    params.set('status', inquiryStatus);
  }
  const response = await fetch('/api/admin/clients?' + params, {
    method, cache: 'no-store', signal: AbortSignal.timeout(45_000),
    headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Terjadi gangguan. Silakan coba lagi.';
}

const prompts = {
  situation: 'Bagaimana prosesnya hari ini? Siapa yang terlibat?',
  problem: 'Di bagian mana pekerjaan tersendat?',
  implication: 'Apa dampaknya terhadap waktu, biaya, atau pelanggan?',
  need: 'Hasil apa yang dianggap berhasil oleh klien?',
  strategy: 'Tulis prioritas, cara penerapan, ruang lingkup, dan asumsi.',
  nextStep: 'Catat tindak lanjut beserta target waktunya.',
};

function ClientEditor({ client, busy, onSave }: {
  client: Client; busy: boolean; onSave: (body: object) => Promise<Client | undefined>;
}) {
  const [version, setVersion] = useState(client.sales_version);
  const [stage, setStage] = useState(clientStage(client));
  const [sales, setSales] = useState({ ...blankRecord, ...client.sales_record });
  const workflow = client.sales_record.workflow;
  const legacy = !workflow && hasLegacyMilestones(client.sales_record);
  const update = (key: RecordField, value: string) => setSales(previous => ({ ...previous, [key]: value }));

  async function save(event: FormEvent) {
    event.preventDefault();
    const saved = await onSave({ id: String(client.id), version, stage, sales });
    if (saved) setVersion(saved.sales_version);
  }

  async function saveDocument(action: DocumentAction, data?: object) {
    const saved = await onSave({ id: String(client.id), version, action, data });
    if (saved) {
      setVersion(saved.sales_version);
      setStage(clientStage(saved));
    }
    return saved;
  }

  return <>
    <form className={s.editor} onSubmit={save}>
      <fieldset disabled={busy}>
        {workflow ? <p>Tahap proyek · {stages[clientStage(client)]}</p> : <label className={s.stage}>Tahap
          <select value={stage} onChange={event => setStage(event.target.value as Stage)}>
            {Object.entries(stages).filter(([value]) => legacy || value === stage || ['intake', 'discovery', 'closed'].includes(value)).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>}
        <h3>SPIN dan strategi</h3>
        <div className={s.fields}>{(Object.keys(noteFields) as (keyof typeof noteFields)[]).map(key => (
          <label key={key}>{noteFields[key]}
            <textarea rows={3} maxLength={1500} value={sales[key]} placeholder={prompts[key]} onChange={event => update(key, event.target.value)} />
          </label>
        ))}</div>
        {legacy && <details className={s.documents}>
          <summary>Riwayat dokumen sebelumnya</summary>
          <p>Simpan nomor dokumen dan tanggal sesuai pekerjaan yang sudah dilakukan.</p>
          <div className={s.fields}>{(Object.keys(documentFields) as (keyof typeof documentFields)[]).map(key => (
            <label key={key}>{documentFields[key]}
              <input type={key.endsWith('On') ? 'date' : 'text'} maxLength={180} value={sales[key]} onChange={event => update(key, event.target.value)} />
            </label>
          ))}</div>
        </details>}
        <button className={s.primary} type="submit">{busy ? 'Menyimpan…' : 'Simpan catatan SPIN'}</button>
      </fieldset>
    </form>
    {!legacy && <ProjectDocumentEditor client={client} busy={busy} onSave={saveDocument} />}
  </>;
}

function ManualClient({ busy, onSave }: { busy: boolean; onSave: (body: object) => Promise<boolean> }) {
  const submission = useRef<{ signature: string; requestId: string } | null>(null);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const signature = JSON.stringify(data);
    if (submission.current?.signature !== signature) submission.current = { signature, requestId: crypto.randomUUID() };
    if (await onSave({ ...data, requestId: submission.current.requestId })) {
      submission.current = null;
      form.reset();
    }
  }
  return <details className={s.add}>
    <summary><Plus size={18} aria-hidden="true" /> Tambah kontak</summary>
    <form onSubmit={save}><fieldset disabled={busy}>
      <div className={s.fields}>
        <label>Nama bisnis<input name="name" maxLength={160} required /></label>
        <label>Nama kontak<input name="contact" maxLength={120} required /></label>
        <label>Email (opsional)<input name="email" type="email" maxLength={254} /></label>
        <label>Catatan kontak (opsional)<textarea name="notes" rows={2} maxLength={2500} placeholder="Asal kontak, nomor WhatsApp, atau kebutuhan awal" /></label>
      </div>
      <button type="submit" className={s.primary}>Simpan kontak</button>
    </fieldset></form>
  </details>;
}

export function ClientDashboard({ session, inquiries = false, active = true }: { session: Session; inquiries?: boolean; active?: boolean }) {
  const [list, setList] = useState<ClientList>(emptyList);
  const [selected, setSelected] = useState<string>();
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Stage | ''>('');
  const [inquiryStatus, setInquiryStatus] = useState('open');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const requestVersion = useRef(0);
  const writing = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const load = useCallback(async (current: Session, target: number, keepNotice = false) => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError('');
    if (!keepNotice) setNotice('');
    try {
      const result: ClientList = await request(current, 'GET', target, undefined, inquiries ? inquiryStatus : undefined);
      if (mounted.current && version === requestVersion.current) setList(result);
    } catch (failure) {
      if (mounted.current && version === requestVersion.current) setError(errorMessage(failure));
    } finally {
      if (mounted.current && version === requestVersion.current) setLoading(false);
    }
  }, [inquiries, inquiryStatus]);

  useEffect(() => {
    if (!active) return;
    const scheduled = window.setTimeout(() => { void load(session, page); }, 0);
    return () => window.clearTimeout(scheduled);
  }, [session, page, load, active]);

  async function write(method: 'POST' | 'PATCH', body: object) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await request(session, method, page, body) as {client: Client};
      if (!mounted.current) return;
      if (method === 'PATCH') {
        setList(previous => ({ ...previous, clients: previous.clients.map(client =>
          client.id === result.client.id ? result.client : client,
        ) }));
      }
      setNotice('action' in body && body.action === 'reviewInquiry' ? 'Permintaan masuk tahap diskusi SPIN. Buka tab Klien dan proyek untuk melanjutkan.' : method === 'POST' ? 'Kontak tersimpan.' : 'Catatan tersimpan.');
      if (method === 'POST' && page !== 0) setPage(0);
      else await load(session, page, true);
      return result.client;
    } catch (failure) { if (mounted.current) setError(errorMessage(failure)); }
    finally { if (mounted.current) setBusy(false); writing.current = false; }
  }

  const term = query.trim().toLocaleLowerCase('id-ID');
  const displayed = list.clients.filter(client => (!filter || clientStage(client) === filter) &&
    [client.hotel_name, client.contact_name, client.email, client.request_id, client.intake?.whatsapp].some(value => value?.toLocaleLowerCase('id-ID').includes(term)));
  const cards = [
    ['Total kontak', list.count],
    ['Permintaan baru', list.totals.intake ?? 0],
    ['Proposal', list.totals.proposal ?? 0],
    ['Proyek aktif', (list.totals.agreed ?? 0) + (list.totals.delivery ?? 0) + (list.totals.handover ?? 0)],
    ['Selesai', list.totals.completed ?? 0],
  ] as const;

  const heading = inquiries ? 'Antrean permintaan' : 'Daftar kontak';
  const headingId = inquiries ? 'incoming-list-title' : 'client-list-title';
  return <section className={s.clientPanel} aria-label={inquiries ? heading : 'Klien dan proyek'}>
      {!inquiries && <dl className={s.stats}>{cards.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{loading || error && list.count === 0 ? '—' : value}</dd></div>)}</dl>}
      <section className={s.workspace} aria-labelledby={headingId}>
        <div className={s.toolbar}>
          <h2 id={headingId}>{heading}</h2>
          <button className={s.control} type="button" disabled={busy || loading} onClick={() => load(session, page)}><RefreshCw size={16} aria-hidden="true" /> Perbarui</button>
        </div>
        {!inquiries && <ManualClient busy={busy || loading} onSave={async body => Boolean(await write('POST', body))}/>}
        <div className={s.filters}>
          <label>Cari di halaman ini<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Bisnis, kontak, atau nomor referensi" /></label>
          {inquiries ? <label>Status tinjauan<select value={inquiryStatus} disabled={busy || loading}
            onChange={event => { setInquiryStatus(event.target.value); setPage(0); setSelected(undefined); }}>
            <option value="open">Menunggu tinjauan</option><option value="handled">Sudah ditangani</option><option value="all">Semua permintaan</option>
          </select></label> : <label>Tahap<select value={filter} onChange={event => setFilter(event.target.value as Stage | '')}>
            <option value="">Semua tahap</option>{Object.entries(stages).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>}
        </div>
        {error && <p className={s.error} role="alert">{error}</p>}
        {notice && <p className={s.notice} role="status">{notice}</p>}
        {loading && <p className={s.empty} role="status">Memuat daftar…</p>}
        {!loading && !error && !displayed.length && <div className={s.empty}>
          {inquiries ? <ClipboardList size={24} aria-hidden="true" /> : <Users size={24} aria-hidden="true" />}
          <h3>{query || filter ? 'Tidak ada hasil di halaman ini' : inquiries ? 'Belum ada permintaan di antrean ini' : 'Belum ada kontak di halaman ini'}</h3>
          {(query || filter) && <p>Coba kata kunci atau tahap lain.</p>}
        </div>}
        <div className={s.clientList} aria-busy={loading}>
        {displayed.map(client => {
          const id = String(client.id);
          const open = id === selected;
          return <article key={id} className={s.client}>
            <div className={s.row}>
              <div><h3>{client.hotel_name}</h3><p>{client.contact_name} · {dateFormat.format(new Date(client.created_at))}</p></div>
              <span className={s.badge} data-state={clientStage(client)}>{stages[clientStage(client)]}</span>
              <button className={s.control} type="button" aria-expanded={open} onClick={() => { setSelected(open ? undefined : id); setError(''); setNotice(''); }} disabled={busy}>
                {open ? 'Tutup' : inquiries ? 'Tinjau' : 'Buka catatan'} <ChevronDown size={16} aria-hidden="true" />
              </button>
            </div>
            {open && <div className={s.clientDetails}>
              <p>{client.source === 'manual' ? 'Kontak manual' : 'Permintaan website'}{client.email && <> · <a href={'mailto:' + encodeURIComponent(client.email)}>{client.email}</a></>}
                {client.intake?.whatsapp && /^\+[1-9]\d{7,14}$/.test(client.intake.whatsapp) && <> · <a href={`https://wa.me/${client.intake.whatsapp.slice(1)}`} target="_blank" rel="noreferrer">Hubungi melalui WhatsApp</a></>}
              </p>
              {client.intake && client.request_id && <p>Nomor referensi <code>{client.request_id}</code></p>}
              {client.notes && <p className={s.original}>{client.notes}</p>}
              {inquiries ? <>
                {clientStage(client) === 'intake' && !client.sales_record.workflow && <div className={s.docActions}>
                  <button type="button" className={s.primary} disabled={busy || loading}
                    onClick={() => void write('PATCH', { id, version: client.sales_version, action: 'reviewInquiry' })}><Check size={16} aria-hidden="true" /> Mulai diskusi SPIN</button>
                </div>}
              </> : <ClientEditor key={id} client={client} busy={busy} onSave={body => write('PATCH', body)} />}
            </div>}
          </article>;
        })}
        </div>
        <div className={s.pagination}>
          <button type="button" disabled={!page || loading || busy} onClick={() => { setSelected(undefined); setPage(page - 1); }}>Sebelumnya</button>
          <span>Halaman {page + 1}</span>
          <button type="button" disabled={!list.hasMore || loading || busy} onClick={() => { setSelected(undefined); setPage(page + 1); }}>Berikutnya</button>
        </div>
      </section>
  </section>;
}
