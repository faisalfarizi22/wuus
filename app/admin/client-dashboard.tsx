'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ClipboardList, Plus, Users } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { blankRecord, clientStage, documentFields, noteFields, stages, type Client, type RecordField, type Stage } from '@/lib/client-workspace';
import { hasLegacyMilestones, type DocumentAction } from '@/lib/client-documents';
import { ProjectDocumentEditor } from './project-documents';
import s from './clients.module.css';

type ClientList = { clients: Client[]; totals: Partial<Record<Stage, number>>; count: number; hasMore: boolean };
const emptyList: ClientList = { clients: [], totals: {}, count: 0, hasMore: false };
const dateFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium' });

async function request(session: Session, method = 'GET', page = 0, body?: object) {
  const response = await fetch('/api/admin/clients?page=' + page, {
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

export function ClientDashboard() {
  const [session, setSession] = useState<Session | null>();
  const [list, setList] = useState<ClientList>(emptyList);
  const [selected, setSelected] = useState<string>();
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Stage | ''>('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const requestVersion = useRef(0);
  const writing = useRef(false);
  const currentUser = useRef<string | undefined>(undefined);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, current) => {
      if (currentUser.current !== current?.user.id) {
        currentUser.current = current?.user.id;
        requestVersion.current++;
        setList(emptyList);
        setSelected(undefined);
        setPage(0);
      }
      setSession(current);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const load = useCallback(async (current: Session, target: number, keepNotice = false) => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError('');
    if (!keepNotice) setNotice('');
    try {
      const result: ClientList = await request(current, 'GET', target);
      if (version === requestVersion.current) setList(result);
    } catch (failure) {
      if (version === requestVersion.current) setError(errorMessage(failure));
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    const scheduled = window.setTimeout(() => { void load(session, page); }, 0);
    return () => window.clearTimeout(scheduled);
  }, [session, page, load]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const result = await supabase.auth.signInWithPassword({ email: String(data.get('email')).trim(), password: String(data.get('password')) });
      if (result.error) throw new Error('Gagal masuk. Periksa email dan kata sandi.');
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true);
    try {
      const result = await supabase.auth.signOut({ scope: 'local' });
      if (result.error) throw new Error('Gagal keluar. Silakan coba lagi.');
      setError('');
      setNotice('');
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }

  async function write(method: 'POST' | 'PATCH', body: object) {
    if (!session || writing.current) return;
    writing.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await request(session, method, page, body) as {client: Client};
      if (currentUser.current !== session.user.id) return;
      if (method === 'PATCH') {
        setList(previous => ({ ...previous, clients: previous.clients.map(client =>
          client.id === result.client.id ? result.client : client,
        ) }));
      }
      setNotice(method === 'POST' ? 'Kontak tersimpan.' : 'Catatan tersimpan.');
      if (method === 'POST' && page !== 0) setPage(0);
      else await load(session, page, true);
      return result.client;
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); writing.current = false; }
  }

  if (session === undefined) return <main className={s.admin} role="status">Memeriksa sesi…</main>;
  if (!session) return <main className={s.login}>
    <form className={s.signin} onSubmit={login}>
      <Link href="/">WUUS</Link>
      <h1>Masuk ke dashboard klien</h1>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>Kata sandi<input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p className={s.error} role="alert">{error}</p>}
      <button type="submit" className={s.primary} disabled={busy}>{busy ? 'Memeriksa…' : 'Masuk'}</button>
    </form>
  </main>;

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

  return <main className={s.admin}>
    <div className={s.shell}>
      <header className={s.header}>
        <div><Link href="/">WUUS <ArrowUpRight size={14} aria-hidden="true" /></Link><h1>Klien dan proyek</h1></div>
        <button type="button" disabled={busy} onClick={logout}>Keluar</button>
      </header>
      <dl className={s.stats}>{cards.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{loading || error && list.count === 0 ? '—' : value}</dd></div>)}</dl>
      <section className={s.workspace} aria-labelledby="client-list-title">
        <div className={s.toolbar}><h2 id="client-list-title"><Users size={22} aria-hidden="true" /> Kontak</h2><button type="button" disabled={busy || loading} onClick={() => load(session, page)}>Perbarui daftar</button></div>
        <ManualClient busy={busy || loading} onSave={async body => Boolean(await write('POST', body))}/>
        <div className={s.filters}>
          <label>Cari di halaman ini<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Bisnis, kontak, atau nomor referensi" /></label>
          <label>Tahap<select value={filter} onChange={event => setFilter(event.target.value as Stage | '')}>
            <option value="">Semua tahap</option>{Object.entries(stages).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>
        </div>
        {error && <p className={s.error} role="alert">{error}</p>}
        {notice && <p className={s.notice} role="status">{notice}</p>}
        {loading && <p role="status">Memuat daftar…</p>}
        {!loading && !error && !displayed.length && <p>{query || filter ? 'Tidak ada kontak yang cocok di halaman ini.' : 'Belum ada kontak di halaman ini.'}</p>}
        {displayed.map(client => {
          const id = String(client.id);
          const open = id === selected;
          return <article key={id} className={s.client}>
            <div className={s.row}>
              <div><h3>{client.hotel_name}</h3><p>{client.contact_name} · {dateFormat.format(new Date(client.created_at))}</p></div>
              <span>{stages[clientStage(client)]}</span>
              <button type="button" aria-expanded={open} onClick={() => { setSelected(open ? undefined : id); setError(''); setNotice(''); }} disabled={busy}>
                <ClipboardList size={17} aria-hidden="true" /> {open ? 'Tutup' : 'Buka catatan'}
              </button>
            </div>
            {open && <div className={s.clientDetails}>
              <p>{client.source === 'manual' ? 'Kontak manual' : 'Permintaan website'}{client.email && <> · <a href={'mailto:' + encodeURIComponent(client.email)}>{client.email}</a></>}
                {client.intake?.whatsapp && /^\+[1-9]\d{7,14}$/.test(client.intake.whatsapp) && <> · <a href={`https://wa.me/${client.intake.whatsapp.slice(1)}`} target="_blank" rel="noreferrer">Hubungi melalui WhatsApp</a></>}
              </p>
              {client.intake && client.request_id && <p>Nomor referensi <code>{client.request_id}</code></p>}
              {client.notes && <p className={s.original}>{client.notes}</p>}
              <ClientEditor key={id} client={client} busy={busy} onSave={body => write('PATCH', body)} />
            </div>}
          </article>;
        })}
        <div className={s.pagination}>
          <button type="button" disabled={!page || loading || busy} onClick={() => { setSelected(undefined); setPage(page - 1); }}>Sebelumnya</button>
          <span>Halaman {page + 1}</span>
          <button type="button" disabled={!list.hasMore || loading || busy} onClick={() => { setSelected(undefined); setPage(page + 1); }}>Berikutnya</button>
        </div>
      </section>
    </div>
  </main>;
}
