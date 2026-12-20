'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, ChevronDown, ClipboardList, Plus, RefreshCw, Users } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { blankRecord, clientEmailCampaign, clientStage, contactHref, documentFields, noteFields, stages, type Client, type RecordField, type Stage } from '@/lib/client-workspace';
import type { CampaignOption } from '@/lib/email-campaign';
import { INTAKE_LABELS } from '@/lib/inquiry';
import { umkmOffers } from '@/lib/umkm-offers';
import { hasLegacyMilestones, type DocumentAction } from '@/lib/client-documents';
import { ProjectDocumentEditor } from './project-documents';
import s from './clients.module.css';

type ClientList = { clients: Client[]; count: number; hasMore: boolean };
const emptyList: ClientList = { clients: [], count: 0, hasMore: false };
const dateFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' });

async function requestClient(session: Session, method = 'GET', body?: object, params = new URLSearchParams()) {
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

function CampaignSelect({ campaigns, value, onChange }: {
  campaigns: CampaignOption[]; value?: string; onChange?: (value: string) => void;
}) {
  return <label>Kampanye email
    <select name="campaignId" value={value} onChange={onChange ? event => onChange(event.target.value) : undefined}>
      <option value="">Tanpa kampanye</option>
      {value && !campaigns.some(campaign => campaign.id === value) && <option value={value}>Kampanye dari catatan kontak</option>}
      {campaigns.map(campaign => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
    </select>
  </label>;
}

function ClientEditor({ client, busy, onSave, campaigns }: {
  client: Client; busy: boolean; onSave: (body: object) => Promise<Client | undefined>; campaigns: CampaignOption[];
}) {
  const [version, setVersion] = useState(client.sales_version);
  const [stage, setStage] = useState(clientStage(client));
  const [sales, setSales] = useState({ ...blankRecord, ...client.sales_record });
  const [identity, setIdentity] = useState({ name: client.hotel_name, contact: client.contact_name, email: client.email });
  const [contact, setContact] = useState(client.sales_record.contact ?? {
    whatsapp: client.intake?.whatsapp ?? '',
    channel: client.intake?.attribution?.source ?? '',
    service: umkmOffers.find(offer => client.intake?.mode === 'quote' && offer.id === client.intake.packageId)?.name ?? '',
    budget: client.intake?.budget ?? '',
  });
  const [followUpOn, setFollowUpOn] = useState(client.sales_record.followUpOn ?? '');
  const [isTest, setIsTest] = useState(Boolean(client.sales_record.isTest));
  const [emailCampaign, setEmailCampaign] = useState(() => clientEmailCampaign(client));
  const workflow = client.sales_record.workflow;
  const legacy = !workflow && hasLegacyMilestones(client.sales_record);
  const update = (key: RecordField, value: string) => setSales(previous => ({ ...previous, [key]: value }));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!workflow && stage === 'closed' && clientStage(client) !== 'closed' &&
      !window.confirm('Tutup kontak ini? Catatan dan dokumen tetap tersimpan.')) return;
    const saved = await onSave({ id: String(client.id), version, stage, sales, contact, followUpOn, isTest,
      ...(emailCampaign !== clientEmailCampaign(client) ? { campaignId: emailCampaign } : {}),
      ...(identity.name !== client.hotel_name || identity.contact !== client.contact_name || identity.email !== client.email ? { identity } : {}),
    });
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
        <h3>Catatan kebutuhan dan strategi</h3>
        <p>SPIN merangkum situasi, masalah, dampak, dan hasil yang diharapkan klien.</p>
        <div className={s.fields}>{(Object.keys(noteFields) as (keyof typeof noteFields)[]).map(key => (
            <label key={key}>{noteFields[key]}
            <textarea rows={3} maxLength={1500} value={sales[key]} placeholder={prompts[key]} onChange={event => update(key, event.target.value)} />
          </label>
        ))}</div>
        <div className={s.fields}>
          <label>Nama bisnis<input required maxLength={160} value={identity.name} onChange={event => setIdentity({ ...identity, name: event.target.value })} /></label>
          <label>Nama kontak<input required maxLength={120} value={identity.contact} onChange={event => setIdentity({ ...identity, contact: event.target.value })} /></label>
          <label>Email<input type="email" maxLength={254} value={identity.email} onChange={event => setIdentity({ ...identity, email: event.target.value })} /></label>
          <label>Tanggal tindak lanjut<input type="date" value={followUpOn} onChange={event => setFollowUpOn(event.target.value)} /></label>
          {Object.entries(contact).map(([key, value]) => <label key={key}>{contactLabels[key as keyof typeof contactLabels]}
            <input value={value} maxLength={key === 'whatsapp' ? 32 : key === 'service' ? 160 : 100} onChange={event => setContact({ ...contact, [key]: event.target.value })} />
          </label>)}
        </div>
        <CampaignSelect campaigns={campaigns} value={emailCampaign} onChange={setEmailCampaign} />
        <label className={s.campaignCheck}><input type="checkbox" checked={isTest} onChange={event => setIsTest(event.target.checked)} /> Tandai sebagai data uji dan keluarkan dari ringkasan</label>
        {legacy && <details className={s.documents}>
          <summary>Riwayat dokumen sebelumnya</summary>
          <p>Simpan nomor dokumen dan tanggal sesuai pekerjaan yang sudah dilakukan.</p>
          <div className={s.fields}>{(Object.keys(documentFields) as (keyof typeof documentFields)[]).map(key => (
            <label key={key}>{documentFields[key]}
              <input type={key.endsWith('On') ? 'date' : 'text'} maxLength={180} value={sales[key]} onChange={event => update(key, event.target.value)} />
            </label>
          ))}</div>
        </details>}
        <button className={s.primary} type="submit">{busy ? 'Menyimpan…' : 'Simpan catatan dan kontak'}</button>
      </fieldset>
    </form>
    {Boolean(client.sales_record.activity?.length) && <details className={s.documents}>
      <summary>Riwayat aktivitas kontak</summary>
      <ol className={s.docSteps}>{client.sales_record.activity?.slice().reverse().map((item, index) => <li className={s.docStep} key={item.at + index}>
        <strong>{item.action}</strong>
        <p>{dateFormat.format(new Date(item.at))} WIB{item.stage && <> · {stages[item.stage]}</>}</p>
      </li>)}</ol>
    </details>}
    {!legacy && <ProjectDocumentEditor client={client} busy={busy} onSave={saveDocument} />}
  </>;
}

const contactLabels = { whatsapp: 'WhatsApp', channel: 'Asal kontak', service: 'Layanan yang diminati', budget: 'Kisaran anggaran' };

export function ManualClient({ busy, onSave, source, campaigns }: { busy: boolean; onSave: (body: object) => Promise<boolean>; source?: string; campaigns?: CampaignOption[] }) {
  const submission = useRef<{ signature: string; requestId: string } | null>(null);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const signature = JSON.stringify(data);
    if (submission.current?.signature !== signature) submission.current = { signature, requestId: crypto.randomUUID() };
    if (await onSave({ ...data, ...(source ? { channel: source } : {}), requestId: submission.current.requestId })) {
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
        {Object.entries(contactLabels).filter(([key]) => key !== 'channel' || !source).map(([key, label]) => <label key={key}>{label}
          <input name={key} type={key === 'whatsapp' ? 'tel' : 'text'} maxLength={key === 'whatsapp' ? 32 : key === 'service' ? 160 : 100} />
        </label>)}
        <label>Catatan kontak<textarea name="notes" rows={2} maxLength={2500} placeholder="Kebutuhan awal atau konteks percakapan" /></label>
        {campaigns && <CampaignSelect campaigns={campaigns} />}
      </div>
      <button type="submit" className={s.primary}>Simpan kontak</button>
    </fieldset></form>
  </details>;
}

function ReviewDate({ busy, reviewOn, onSave }: { busy: boolean; reviewOn: string; onSave: (date: string) => void }) {
  const [date, setDate] = useState(reviewOn);
  return <details className={s.documents}>
    <summary>Jadwalkan tinjauan</summary>
    <form onSubmit={event => { event.preventDefault(); onSave(date); }}>
      <fieldset disabled={busy}>
        <label className={s.stage}>Tanggal tinjauan (WIB)<input type="date" required value={date} onChange={event => setDate(event.target.value)} /></label>
        <button type="submit">Simpan jadwal tinjauan</button>
      </fieldset>
    </form>
    {reviewOn && <button type="button" disabled={busy} onClick={() => onSave('')}>Kembalikan ke antrean sekarang</button>}
  </details>;
}

export function ClientDashboard({ session, inquiries = false, active = true, clientId, due = false, campaignId, onChanged, onContact }: {
  session: Session; inquiries?: boolean; active?: boolean; clientId?: string; due?: boolean; campaignId?: string; onChanged: () => void; onContact: (id: string) => void;
}) {
  const [list, setList] = useState<ClientList>(emptyList);
  const [selected, setSelected] = useState<string>();
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Stage | ''>('');
  const [inquiryStatus, setInquiryStatus] = useState('open');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('newest');
  const [testOnly, setTestOnly] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [campaigns, setCampaigns] = useState<CampaignOption[]>([]);
  const [campaignError, setCampaignError] = useState(false);
  const requestVersion = useRef(0);
  const writing = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    if (!active || inquiries) return;
    let current = true;
    void requestClient(session, 'GET', undefined, new URLSearchParams({ view: 'campaign-options' }))
      .then(result => { if (current) { setCampaigns(result.campaigns); setCampaignError(false); } })
      .catch(() => { if (current) setCampaignError(true); });
    return () => { current = false; };
  }, [session, active, inquiries]);

  const load = useCallback(async (current: Session, target: number, keepNotice = false) => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError('');
    if (!keepNotice) setNotice('');
    try {
      const params = new URLSearchParams({ page: String(target), q: query, from, to, sort, stage: filter });
      if (clientId) params.set('id', clientId);
      if (inquiries) {
        params.set('view', 'inquiries');
        params.set('status', inquiryStatus);
      }
      if (due) params.set('followUp', 'due');
      if (campaignId) params.set('campaign', campaignId);
      if (testOnly) params.set('test', 'true');
      const result = await requestClient(current, 'GET', undefined, params);
      const next: ClientList = clientId ? { clients: [result.client], count: 1, hasMore: false } : result;
      if (mounted.current && version === requestVersion.current) setList(next);
    } catch (failure) {
      if (mounted.current && version === requestVersion.current) {
        setList(emptyList);
        setError(errorMessage(failure));
      }
    } finally {
      if (mounted.current && version === requestVersion.current) setLoading(false);
    }
  }, [campaignId, clientId, inquiries, inquiryStatus, query, from, to, sort, filter, due, testOnly]);

  useEffect(() => {
    if (!active) return;
    const scheduled = window.setTimeout(() => { void load(session, page); }, 250);
    return () => window.clearTimeout(scheduled);
  }, [session, page, load, active]);

  async function write(method: 'POST' | 'PATCH', body: object) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await requestClient(session, method, body) as {client: Client};
      if (!mounted.current) return;
      if (method === 'PATCH') {
        setList(previous => ({ ...previous, clients: previous.clients.map(client =>
          client.id === result.client.id ? result.client : client,
        ) }));
      }
      onChanged();
      const action = 'action' in body ? body.action : undefined;
      const message = action === 'closeInquiry' ? 'Permintaan ditutup dan tetap bisa dilihat di arsip.'
        : action === 'deferInquiry' ? result.client.sales_record.reviewOn ? 'Jadwal tinjauan tersimpan.' : 'Permintaan kembali ke antrean.'
          : method === 'POST' ? 'Kontak tersimpan.' : 'Catatan tersimpan.';
      setNotice(message);
      if (method === 'POST' && page !== 0) setPage(0);
      else await load(session, page, true);
      return result.client;
    } catch (failure) { if (mounted.current) setError(errorMessage(failure)); }
    finally { if (mounted.current) setBusy(false); writing.current = false; }
  }

  function resetFilters() {
    setPage(0); setSelected(undefined); setQuery(''); setFilter(''); setInquiryStatus('open');
    setFrom(''); setTo(''); setSort('newest'); setTestOnly(false);
  }

  const heading = inquiries ? 'Antrean permintaan' : 'Daftar kontak';
  const headingId = inquiries ? 'incoming-list-title' : 'client-list-title';
  return <section className={s.clientPanel} aria-label={inquiries ? heading : 'Klien dan proyek'}>
      <section className={s.workspace} aria-labelledby={headingId}>
        <div className={s.toolbar}>
          <h2 id={headingId}>{clientId ? 'Catatan kontak' : due ? 'Tindak lanjut jatuh tempo' : heading}</h2>
          <button className={s.control} type="button" disabled={busy || loading} onClick={() => load(session, page)}><RefreshCw size={16} aria-hidden="true" /> Perbarui</button>
        </div>
        {clientId && <a className={s.textButton} href="/admin?tab=clients">Kembali ke daftar kontak</a>}
        {campaignId && <p>Kontak dari {campaigns.find(item => item.id === campaignId)?.name ?? 'kampanye email terpilih'} · <a href="/admin?tab=clients">Lihat semua kontak</a></p>}
        {campaignError && <p className={s.error} role="status">Pilihan kampanye email belum bisa dimuat.</p>}
        {!inquiries && !clientId && !due && <ManualClient campaigns={campaigns} busy={busy || loading} onSave={async body => Boolean(await write('POST', body))}/>}
        {!clientId && <div className={s.filters}>
          <label>Cari semua kontak<input value={query} maxLength={160} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="Bisnis, kontak, atau nomor referensi" /></label>
          {inquiries ? <label>Status tinjauan<select value={inquiryStatus} disabled={busy || loading}
            onChange={event => { setInquiryStatus(event.target.value); setPage(0); setSelected(undefined); }}>
            <option value="open">Menunggu tinjauan</option><option value="scheduled">Tinjauan dijadwalkan</option><option value="handled">Sudah ditangani</option><option value="all">Semua permintaan</option>
          </select></label> : <label>Tahap<select value={filter} onChange={event => { setFilter(event.target.value as Stage | ''); setPage(0); }}>
            <option value="">Semua tahap</option>{Object.entries(stages).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>}
          <label>Dari tanggal<input type="date" value={from} max={to || undefined} onChange={event => { setFrom(event.target.value); setPage(0); }} /></label>
          <label>Sampai tanggal<input type="date" value={to} min={from || undefined} onChange={event => { setTo(event.target.value); setPage(0); }} /></label>
          <label>Urutkan<select value={sort} onChange={event => { setSort(event.target.value); setPage(0); }}><option value="newest">Terbaru</option><option value="oldest">Terlama</option></select></label>
          {!inquiries && <label className={s.campaignCheck}><input type="checkbox" checked={testOnly} onChange={event => { setTestOnly(event.target.checked); setPage(0); }} /> Tampilkan data uji</label>}
          <button type="button" onClick={resetFilters}>Bersihkan filter</button>
        </div>}
        {error && <p className={s.error} role="alert">{error}</p>}
        {notice && <p className={s.notice} role="status">{notice}</p>}
        {loading && <p className={s.empty} role="status">Memuat daftar…</p>}
        {!loading && !error && !clientId && <p role="status">{list.count} hasil</p>}
        {!loading && !error && !list.clients.length && <div className={s.empty}>
          {inquiries ? <ClipboardList size={24} aria-hidden="true" /> : <Users size={24} aria-hidden="true" />}
          <h3>Tidak ada hasil yang cocok</h3>
        </div>}
        <div className={s.clientList} aria-busy={loading}>
        {list.clients.map(client => {
          const id = String(client.id);
          const open = id === (clientId ?? selected);
          const whatsapp = client.sales_record.contact?.whatsapp ?? client.intake?.whatsapp;
          return <article key={id} className={s.client}>
            <div className={s.row}>
              <div><h3>{client.hotel_name}</h3><p>{client.contact_name} · {dateFormat.format(new Date(client.created_at))} WIB</p>
                {client.sales_record.followUpOn && <p>Tindak lanjut {client.sales_record.followUpOn}</p>}
                {inquiries && client.sales_record.reviewOn && <p>Jadwal tinjauan {client.sales_record.reviewOn}</p>}</div>
              <span className={s.badge} data-state={clientStage(client)}>{stages[clientStage(client)]}</span>
              {!clientId && <button className={s.control} type="button" aria-expanded={open} onClick={() => { setSelected(open ? undefined : id); setError(''); setNotice(''); }} disabled={busy}>
                {open ? 'Tutup' : inquiries ? 'Tinjau' : 'Buka catatan'} <ChevronDown size={16} aria-hidden="true" />
              </button>}
            </div>
            {open && <div className={s.clientDetails}>
              <p>{client.source === 'manual' ? 'Kontak manual' : client.source === 'chat' ? 'Chat website' : 'Permintaan website'}{client.email && <> · <a href={'mailto:' + encodeURIComponent(client.email)}>{client.email}</a></>}
                {whatsapp && /^\+[1-9]\d{7,14}$/.test(whatsapp) && <> · <a href={`https://wa.me/${whatsapp.slice(1)}`} target="_blank" rel="noreferrer">WhatsApp {whatsapp}</a></>}
              </p>
              {client.request_id && <p>Nomor referensi <code>{client.request_id}</code></p>}
              {client.intake && <>
                <p>{INTAKE_LABELS[client.intake.mode]}{client.intake.mode === 'quote' && <> · Paket {umkmOffers.find(offer => client.intake?.mode === 'quote' && offer.id === client.intake.packageId)?.name}</>}</p>
                {client.intake.budget && <p>Anggaran dari formulir · {client.intake.budget}</p>}
                {client.intake.attribution && <p>Sumber formulir · {Object.values(client.intake.attribution).join(' / ')}</p>}
              </>}
              {!clientId && <a href={contactHref(id)} onClick={event => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault(); onContact(id);
              }}>Buka halaman kontak</a>}
              {client.notes && <p className={s.original}>{client.notes}</p>}
              {inquiries ? <>
                {clientStage(client) === 'intake' && !client.sales_record.workflow && <div className={s.docActions}>
                  <button type="button" className={s.primary} disabled={busy || loading}
                    onClick={async () => { if (await write('PATCH', { id, version: client.sales_version, action: 'reviewInquiry' })) onContact(id); }}><Check size={16} aria-hidden="true" /> Mulai diskusi SPIN</button>
                  <button type="button" disabled={busy || loading} onClick={() => {
                    if (window.confirm('Tutup permintaan ini? Riwayatnya tetap tersimpan di arsip.')) void write('PATCH', { id, version: client.sales_version, action: 'closeInquiry' });
                  }}>Tutup permintaan</button>
                </div>}
                {clientStage(client) === 'intake' && !client.sales_record.workflow && <ReviewDate key={client.sales_record.reviewOn ?? ''} busy={busy || loading} reviewOn={client.sales_record.reviewOn ?? ''} onSave={reviewOn => {
                  void write('PATCH', { id, version: client.sales_version, action: 'deferInquiry', reviewOn });
                }} />}
              </> : <ClientEditor key={id} client={client} campaigns={campaigns} busy={busy} onSave={body => write('PATCH', body)} />}
            </div>}
          </article>;
        })}
        </div>
        {!clientId && (page > 0 || list.hasMore) && <div className={s.pagination}>
          <button type="button" disabled={!page || loading || busy} onClick={() => { setSelected(undefined); setPage(page - 1); }}>Sebelumnya</button>
          <span>Halaman {page + 1}</span>
          <button type="button" disabled={!list.hasMore || loading || busy} onClick={() => { setSelected(undefined); setPage(page + 1); }}>Berikutnya</button>
        </div>}
      </section>
  </section>;
}
