'use client';

import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, Download, Mail, Monitor, Plus, RefreshCw, Send, Smartphone } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { campaignDeliveryLabels, campaignDesignLengths, campaignLengths, campaignPresets, campaignReportLabels, renderCampaign, type Campaign, type CampaignAudience, type CampaignContent, type CampaignDeliveryReceipt, type CampaignDeliverySummary, type CampaignFunnel, type CampaignReportEvent, type CampaignReportPage } from '@/lib/email-campaign';
import type { CampaignCsv } from '@/lib/campaign-csv';
import s from './clients.module.css';

const states = {
  draft: 'Draf',
  creating: 'Menyiapkan draf di Resend',
  prepared: 'Siap ditinjau',
  sending: 'Menunggu konfirmasi Resend',
  submitted: 'Diterima Resend',
  uncertain: 'Perlu diperiksa',
} as const;

const labels = {
  name: 'Nama kampanye',
  subject: 'Subjek',
  preview: 'Teks pratinjau',
  title: 'Judul email',
  body: 'Isi email',
  button: 'Teks tombol',
  destination: 'Tautan tombol',
} as const;
const emptyCampaign: CampaignContent = {
  name: '', subject: '', preview: '', title: '', body: '', button: '', destination: '', showExample: false,
};

type Setup = { connected: boolean; testReady: boolean; enabled: boolean; address: string | null; from: string | null };
type Overview = { campaigns: Campaign[]; setup: Setup };
const api = '/api/admin/campaigns';

async function request<T>(session: Session, query = '', body?: object): Promise<T> {
  const response = await fetch(api + query, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store', signal: AbortSignal.timeout(65_000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || 'Hasil belum terkonfirmasi. Perbarui riwayat kampanye.');
  return result as T;
}

function showStatus(campaign: Campaign) {
  if (campaign.provider_status === 'direct') return campaign.status === 'submitted' ? 'Pengiriman diproses' : 'Antrean email';
  if (campaign.provider_status === 'importing') return 'Mengimpor CSV ke Resend';
  if (campaign.provider_status === 'sent') return 'Dikirim oleh Resend';
  if (campaign.provider_status === 'failed') return 'Gagal di Resend';
  if (campaign.provider_status === 'canceled' || campaign.provider_status === 'cancelled') return 'Dibatalkan di Resend';
  return states[campaign.status];
}

export function EmailCampaignPanel({ session }: { session: Session }) {
  const [overview, setOverview] = useState<Overview>();
  const [selected, setSelected] = useState<Campaign>();
  const [content, setContent] = useState<CampaignContent>(emptyCampaign);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [csv, setCsv] = useState<{ name: string; raw: string; parsed: CampaignCsv }>();
  const [savedRecipients, setSavedRecipients] = useState<string[]>();
  const [consent, setConsent] = useState(false);
  const [consentSource, setConsentSource] = useState('');
  const [reportEvent, setReportEvent] = useState<CampaignReportEvent>('delivered');
  const [report, setReport] = useState<{ count: number; remaining: boolean }>();
  const [delivery, setDelivery] = useState<CampaignDeliverySummary>();
  const [receipts, setReceipts] = useState<CampaignDeliveryReceipt[]>();
  const [sales, setSales] = useState<{ id: string; data?: CampaignFunnel; error?: string }>();
  const [salesRevision, setSalesRevision] = useState(0);
  const [audience, setAudience] = useState<CampaignAudience>();
  const [review, setReview] = useState(false);
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const draftId = useRef('');
  const running = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const reviewButton = useRef<HTMLButtonElement>(null);
  const composerHeading = useRef<HTMLHeadingElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const setup = overview?.setup;
  const savedContent = selected?.content ?? emptyCampaign;
  const changed = Boolean(csv) || JSON.stringify(content) !== JSON.stringify(savedContent);
  const locked = Boolean(selected && selected.status !== 'draft');
  const direct = selected?.provider_status === 'direct';
  const reviewing = review && Boolean(audience) && (selected?.status === 'prepared' || selected?.status === 'draft');
  const selectedId = selected?.id;
  const selectedVersion = selected?.version;
  const selectedStatus = selected?.status;

  useEffect(() => {
    if (!selectedId) return;
    let current = true;
    void request<{ sales: CampaignFunnel }>(session, '?view=sales&id=' + selectedId)
      .then(result => { if (current) setSales({ id: selectedId, data: result.sales }); })
      .catch(cause => { if (current) setSales({ id: selectedId, error: cause.message }); });
    return () => { current = false; };
  }, [session, selectedId, selectedVersion, selectedStatus, salesRevision]);

  useEffect(() => {
    if (reviewing && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [reviewing]);

  useEffect(() => {
    let active = true;
    request<Overview>(session).then(result => { if (active) setOverview(result); })
      .catch(cause => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, [session]);

  function select(campaign?: Campaign) {
    setSelected(campaign);
    setContent(campaign?.content ?? emptyCampaign);
    setCsv(undefined);
    setSavedRecipients(undefined);
    setConsent(false);
    setConsentSource('');
    setReport(undefined);
    setDelivery(undefined);
    setReceipts(undefined);
    draftId.current = '';
    setReview(false);
    setApproved(false);
    setError('');
    setNotice('');
    composerHeading.current?.focus();
  }

  function dismissReview() {
    dialog.current?.close();
    setReview(false);
    setApproved(false);
    reviewButton.current?.focus();
  }

  function applyPreset(preset: CampaignContent) {
    if (JSON.stringify(content) === JSON.stringify(savedContent) || window.confirm('Ganti isi email dengan template ini?')) {
      setContent(preset);
    }
  }

  function track(campaign: Campaign) {
    setSelected(campaign);
    setContent(campaign.content);
    setOverview(previous => previous && ({
      ...previous, campaigns: [campaign, ...previous.campaigns.filter(row => row.id !== campaign.id)],
    }));
  }

  async function perform(task: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try { await task(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Kampanye belum dapat diproses.'); }
    finally { running.current = false; setBusy(false); }
  }

  async function reload() {
    const result = await request<Overview>(session);
    setOverview(result);
    const latest = result.campaigns.find(row => row.id === (selected?.id ?? draftId.current));
    if (latest && (!changed || latest.status !== 'draft' || !selected)) {
      setSelected(latest);
      setContent(latest.content);
      if (latest.provider_status === 'direct') {
        setReceipts(undefined);
        setDelivery((await request<{ delivery: CampaignDeliverySummary }>(session, '?view=delivery&id=' + latest.id)).delivery);
      }
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    await perform(async () => {
      draftId.current ||= crypto.randomUUID();
      const saved = await request<{ campaign: Campaign }>(session, '', {
        action: 'save', id: selected?.id ?? draftId.current, version: selected?.version ?? 0, content,
        ...(csv ? { csv: csv.raw } : {}),
      });
      track(saved.campaign);
      if (csv) setSavedRecipients(csv.parsed.recipients);
      setCsv(undefined);
      setConsent(false);
      setNotice('Draf tersimpan.');
    });
  }

  async function chooseCsv(file: File) {
    setCsv(undefined);
    setConsent(false);
    await perform(async () => {
      if (file.size > 256 * 1024) throw new Error('Ukuran CSV maksimal 256 KB.');
      const bytes = await file.arrayBuffer();
      let raw: string;
      try { raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
      catch { throw new Error('File harus menggunakan format CSV UTF-8. Simpan ulang dari Excel atau Google Sheets.'); }
      const checked = await request<{ csv: CampaignCsv }>(session, '', { action: 'inspectCsv', csv: raw });
      setCsv({ name: file.name, raw, parsed: checked.csv });
    });
  }

  async function action(name: 'test' | 'finishImport' | 'send' | 'sendDirect' | 'processDirect' | 'refresh') {
    if (!selected) return;
    await perform(async () => {
      type Result = { campaign?: Campaign; tested?: boolean; importing?: boolean; refreshing?: boolean; delivery?: CampaignDeliverySummary; deferred?: boolean };
      let result = await request<Result>(session, '', {
        id: selected.id, version: selected.version, action: name,
        ...(name === 'sendDirect' ? { consent, consentSource } : {}),
        ...((name === 'send' || name === 'sendDirect') && audience && approved ? {
          confirmation: 'SEND_WUUS_SUBSCRIBERS', count: audience.count, audienceFingerprint: audience.fingerprint,
        } : {}),
      });
      if (result.campaign) track(result.campaign);
      if (result.delivery) {
        setReceipts(undefined);
        setReview(false);
        setDelivery(result.delivery);
        while (result.campaign?.status === 'sending' && result.delivery?.queued && !result.delivery.processing && !result.deferred) {
          setNotice('Antrean sedang diproses. Biarkan halaman ini terbuka untuk melanjutkan.');
          result = await request<Result>(session, '', {
            action: 'processDirect', id: result.campaign.id, version: result.campaign.version,
          });
          if (result.campaign) track(result.campaign);
          if (result.delivery) setDelivery(result.delivery);
        }
        setSalesRevision(previous => previous + 1);
        setNotice(result.deferred || result.campaign?.status === 'sending'
          ? 'Sebagian antrean tertunda. Periksa status sebelum melanjutkan.'
          : 'Pemrosesan antrean selesai. Lihat ringkasan pengiriman.');
      }
      if (result.tested) setNotice('Uji diterima Resend. Periksa inbox internal Owner.');
      if (result.importing) setNotice('Resend sedang mengimpor daftar. Pilih Periksa impor untuk melanjutkan.');
      if (name === 'finishImport' && result.campaign) setNotice('Daftar berhasil diperiksa. Anda bisa meninjau penerima sebelum mengirim.');
      if (result.refreshing) setNotice('Resend masih memproses pengiriman.');
      if (name === 'send') {
        setReview(false);
        setNotice('Resend menerima permintaan kirim. Perbarui status untuk melihat perkembangan.');
        requestAnimationFrame(() => composerHeading.current?.focus());
      }
    });
  }

  async function checkAudience() {
    if (!selected) return;
    await perform(async () => {
      setApproved(false);
      setAudience(undefined);
      const result = await request<{ audience: CampaignAudience }>(session, '?view=audience&id=' + selected.id);
      setAudience(result.audience);
      setReview(true);
    });
  }

  async function loadReport() {
    if (!selected) return;
    await perform(async () => {
      const params = new URLSearchParams({ view: 'report', id: selected.id, event: reportEvent });
      let count = 0;
      for (let page = 0; page < 10; page++) {
        const result = await request<CampaignReportPage>(session, '?' + params);
        count += result.count;
        if (!result.hasMore) {
          setReport({ count, remaining: false });
          return;
        }
        if (!result.next || result.next === params.get('after')) throw new Error('Halaman laporan Resend belum dapat dibaca.');
        params.set('after', result.next);
        await new Promise(resolve => setTimeout(resolve, 550));
      }
      setReport({ count, remaining: true });
    });
  }

  return <div className={s.campaignPanel}>
    <div className={s.campaignTools}>
      {setup && <p className={s.campaignSetup}>
        {!setup.connected ? 'Lengkapi API, pengirim, dan alamat usaha untuk mengirim kampanye.'
          : setup.enabled ? <>Pengirim <strong>{setup.from}</strong></>
          : 'Pengiriman kampanye dijeda.'}
      </p>}
      <div className={s.docActions}>
        <button type="button" disabled={busy} onClick={() => void perform(reload)}><RefreshCw size={16} aria-hidden="true" /> Perbarui</button>
        <button type="button" disabled={busy} onClick={() => { if (!changed || window.confirm('Tinggalkan perubahan draf yang belum disimpan?')) select(); }}><Plus size={16} aria-hidden="true" /> Draf baru</button>
        <button className={s.previewJump} type="button" onClick={() => previewHeading.current?.focus()}><ArrowDown size={16} aria-hidden="true" /> Pratinjau</button>
      </div>
    </div>
    {!overview && !error && <p role="status">Memuat kampanye…</p>}
    {error && !reviewing && <p className={s.error} role="alert">{error}</p>}
    {notice && <p className={s.notice} role="status">{notice}</p>}
    <div className={s.campaignLayout}>
      <section className={s.campaignComposer} aria-labelledby="composer-title">
        <div className={s.toolbar}>
          <h2 id="composer-title" ref={composerHeading} tabIndex={-1}>{locked ? 'Isi kampanye' : 'Susun email'}</h2>
          {selected && <span className={s.badge} data-state={selected.status}>{showStatus(selected)}</span>}
        </div>
        <form onSubmit={save}>
          <fieldset disabled={busy || locked}>
            {!locked && <div className={s.campaignTemplates} role="group" aria-label="Template email">
              {campaignPresets.map(({ label, content: preset }) => <button type="button" key={preset.layout}
                aria-pressed={content.layout === preset.layout} onClick={() => applyPreset(preset)}>{label}</button>)}
            </div>}
            <div className={s.fields}>{(Object.keys(labels) as (keyof typeof labels)[]).map(key => (
              <Fragment key={key}>
                {key === 'body' && content.layout && <label className={s.campaignWide}>Pengantar
                  <input maxLength={campaignDesignLengths.lead} value={content.lead ?? ''} onChange={event => setContent({ ...content, lead: event.target.value })} />
                </label>}
                <label className={key === 'button' || key === 'destination' ? undefined : s.campaignWide}>{labels[key]}
                  {key === 'body'
                    ? <textarea rows={7} maxLength={campaignLengths[key]} value={content[key]} required onChange={event => setContent({ ...content, [key]: event.target.value })} />
                    : <input type={key === 'destination' ? 'url' : 'text'} maxLength={campaignLengths[key]} value={content[key]} required={key !== 'preview'} onChange={event => setContent({ ...content, [key]: event.target.value })} />}
                </label>
              </Fragment>
            ))}</div>
            {content.offer && <div className={s.fields}>
              <label className={s.campaignWide}>Biaya pembuatan
                <input required maxLength={campaignDesignLengths.price} value={content.offer.price} onChange={event => {
                  if (content.offer) setContent({ ...content, offer: { ...content.offer, price: event.target.value } });
                }} />
              </label>
              <label className={s.campaignWide}>Rincian biaya
                <textarea required rows={3} maxLength={campaignDesignLengths.details} value={content.offer.details} onChange={event => {
                  if (content.offer) setContent({ ...content, offer: { ...content.offer, details: event.target.value } });
                }} />
              </label>
            </div>}
            <label className={s.campaignCheck}><input type="checkbox" checked={content.showExample} onChange={event => setContent({ ...content, showExample: event.target.checked })} /> Tampilkan gambar contoh desain</label>
            {(content.layout === 'introduction-v1' || content.layout === 'property-v1') && (
              <label className={s.campaignCheck}>
                <input type="checkbox" checked={Boolean(content.showcaseLink)}
                  onChange={event => setContent({ ...content, showcaseLink: event.target.checked || undefined })} />
                Tampilkan tautan tambahan ke {content.layout === 'property-v1' ? 'contoh tur 3D' : 'contoh desain'}
              </label>
            )}
            {!locked && <div className={s.csvPicker}><input id="campaign-upload" type="file" accept=".csv,text/csv" aria-describedby="campaign-csv-help" onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void chooseCsv(file);
            }} /><label htmlFor="campaign-upload">Pilih file CSV</label><span>{csv?.name ?? 'Belum ada file dipilih'}</span></div>}
            {!locked && <div id="campaign-csv-help" className={s.campaignSetup}>
              <p>Gunakan kolom Email. Maksimal 1.000 alamat unik per kampanye.</p>
              <a className={s.csvTemplate} href="/templates/penerima-wuus.csv" download><Download size={16} aria-hidden="true" /> Unduh template CSV</a>
            </div>}
            {csv && <p className={s.campaignSetup} role="status">{csv.name} · {csv.parsed.recipients.length} alamat siap disimpan · {csv.parsed.duplicates} duplikat · {csv.parsed.invalid} baris tidak valid · {csv.parsed.unsubscribed} berhenti berlangganan</p>}
            {!csv && selected?.csv_count != null && <p className={s.campaignSetup}>{selected.csv_count} alamat dari CSV</p>}
            {(csv?.parsed.recipients ?? savedRecipients)?.length ? <details>
              <summary>Lihat alamat dari CSV</summary>
              <ul className={s.campaignRecipients}>{(csv?.parsed.recipients ?? savedRecipients)?.map(email => <li key={email}>{email}</li>)}</ul>
            </details> : !locked && selected?.csv_count && !csv && <button type="button" className={s.control} onClick={() => void perform(async () => {
              const result = await request<{ recipients: string[] }>(session, '?view=csv&id=' + selected.id);
              setSavedRecipients(result.recipients);
            })}>Lihat CSV tersimpan</button>}
            {!locked && <button type="submit" className={s.primary} disabled={busy || !overview || Boolean(csv && !csv.parsed.recipients.length)}>{busy ? 'Memproses…' : 'Simpan draf'}</button>}
          </fieldset>
        </form>
        {!selected && <p className={s.campaignSetup}>Simpan draf beserta CSV untuk meninjau penerima atau kirim uji ke Owner.</p>}
        {selected?.status === 'draft' && selected.csv_count != null && <><label>Sumber persetujuan penerima
          <input value={consentSource} maxLength={300} disabled={busy || changed} placeholder="Contoh: formulir berlangganan WUUS" onChange={event => setConsentSource(event.target.value)} />
        </label><label className={s.campaignCheck}>
          <input type="checkbox" checked={consent} disabled={busy || changed} onChange={event => setConsent(event.target.checked)} />
          Semua alamat ini telah setuju menerima email pemasaran WUUS.
        </label></>}
        {selected && <div className={s.docActions}>
          {selected.status === 'draft' && <button type="button" disabled={busy || changed || !setup?.testReady} onClick={() => void action('test')}>Kirim uji ke Owner</button>}
          {selected.status === 'draft' && <button type="button" className={s.primary} ref={reviewButton} disabled={busy || changed || !selected.csv_count || !consent || !consentSource.trim() || !setup?.enabled || !setup.connected} onClick={() => void checkAudience()}>Tinjau penerima</button>}
          {selected.status === 'creating' && selected.provider_status === 'importing' && <button type="button" className={s.primary} disabled={busy || !setup?.enabled} onClick={() => void action('finishImport')}>Periksa impor</button>}
          {selected.status === 'prepared' && <button ref={reviewButton} className={s.primary} type="button" disabled={busy || !setup?.enabled || !setup.connected} onClick={() => void checkAudience()}>Tinjau penerima</button>}
          {selected.provider_id && <button type="button" disabled={busy} onClick={() => void action('refresh')}>Periksa status Resend</button>}
          {direct && <button type="button" disabled={busy} onClick={() => void perform(async () => {
            setDelivery((await request<{ delivery: CampaignDeliverySummary }>(session, '?view=delivery&id=' + selected.id)).delivery);
            setReceipts(undefined);
          })}>Lihat status pengiriman</button>}
          {direct && selected.status === 'sending' && <button type="button" className={s.primary} disabled={busy || !setup?.enabled || !setup.connected} onClick={() => void action('processDirect')}>Lanjutkan antrean</button>}
        </div>}
        {selected?.recipient_count != null && <p className={s.campaignSetup}>{selected.recipient_count} penerima dikonfirmasi</p>}
        {direct && delivery && <ul className={s.campaignDelivery} aria-label="Ringkasan pengiriman">
          <li>Diterima Resend <strong>{delivery.accepted}</strong></li>
          <li>Dalam antrean <strong>{delivery.queued + delivery.processing}</strong></li>
          {delivery.blocked > 0 && <li>Dikecualikan <strong>{delivery.blocked}</strong></li>}
          {delivery.failed > 0 && <li>Ditolak Resend <strong>{delivery.failed}</strong></li>}
          {delivery.uncertain > 0 && <li>Perlu diperiksa <strong>{delivery.uncertain}</strong></li>}
        </ul>}
        {direct && selected && <>
          <button type="button" disabled={busy} onClick={() => void perform(async () => {
            setReceipts((await request<{ receipts: CampaignDeliveryReceipt[] }>(session, '?view=delivery&details=1&id=' + selected.id)).receipts);
          })}>Lihat status per penerima</button>
          {receipts && <ul className={s.campaignRecipients} aria-label="Status per penerima">{receipts.map(receipt => (
            <li key={receipt.email}>{receipt.email} · {campaignDeliveryLabels[receipt.status]}</li>
          ))}</ul>}
        </>}
        {selected?.provider_id && <a className={s.control} href={`https://resend.com/broadcasts/${selected.provider_id}`} target="_blank" rel="noreferrer">Buka di Resend <ArrowUpRight size={15} aria-hidden="true" /></a>}
        {selected?.status === 'submitted' && selected.provider_id && <div className={s.campaignComposer}>
          <h3>Laporan kampanye</h3>
          <label>Jenis aktivitas<select disabled={busy} value={reportEvent} onChange={event => {
            setReportEvent(event.target.value as CampaignReportEvent); setReport(undefined);
          }}>{Object.entries(campaignReportLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <button type="button" disabled={busy} onClick={() => void loadReport()}>Muat laporan Resend</button>
          {report && <p role="status">{report.remaining ? 'Sedikitnya ' : ''}{report.count} penerima · {campaignReportLabels[reportEvent]}</p>}
        </div>}
        {selected && !selected.provider_id && (selected.status === 'uncertain' || selected.status === 'creating' && selected.provider_status !== 'importing') &&
          <p>Periksa segmen, impor, atau draf di Resend dengan referensi <code>{selected.id}</code> sebelum membuat pengganti.</p>}
      </section>
      <section className={s.campaignPreview} aria-labelledby="preview-title">
        <div className={s.toolbar}>
          <h2 id="preview-title" ref={previewHeading} tabIndex={-1}>Pratinjau email</h2>
          <div className={s.previewDevices} role="group" aria-label="Ukuran pratinjau">
            <button type="button" aria-label="Komputer" title="Komputer" aria-pressed={!mobilePreview} onClick={() => setMobilePreview(false)}><Monitor size={17} aria-hidden="true" /></button>
            <button type="button" aria-label="Ponsel" title="Ponsel" aria-pressed={mobilePreview} onClick={() => setMobilePreview(true)}><Smartphone size={17} aria-hidden="true" /></button>
          </div>
        </div>
        {/* Local campaign images need the page origin. Scripts, forms and top navigation stay disabled. */}
        <iframe title="Pratinjau email kampanye" sandbox="allow-same-origin" data-mobile={mobilePreview} srcDoc={renderCampaign(content, setup?.address ?? '', 'preview')} />
      </section>
    </div>
    {selectedId && <section className={s.campaignComposer} aria-labelledby="campaign-sales-title">
      <div className={s.toolbar}><h2 id="campaign-sales-title">Hasil kampanye</h2><button type="button" onClick={() => setSalesRevision(previous => previous + 1)}>Perbarui hasil</button></div>
      {sales?.id === selectedId && sales.error && <p className={s.error} role="alert">{sales.error}</p>}
      {sales?.id === selectedId && sales.data && <>
        <dl className={s.campaignFunnel}>
          <div><dt>Diterima Resend</dt><dd>{sales.data.accepted ?? '—'}</dd></div>
          <div><dt>Respons tercatat</dt><dd>{sales.data.responses}</dd></div>
          <div><dt>Klien sepakat</dt><dd>{sales.data.closed}</dd></div>
          <div><dt>DP dibayar</dt><dd>{sales.data.depositPaid}</dd></div>
        </dl>
        <p className={s.campaignSetup}>Formulir dari tautan kampanye tercatat langsung. Untuk balasan email atau WhatsApp, pilih kampanyenya di catatan kontak.</p>
        <Link className={s.textButton} href={'/admin?tab=clients&campaign=' + selectedId}>Lihat kontak kampanye <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </>}
      {sales?.id !== selectedId && <p role="status">Memuat hasil kampanye…</p>}
    </section>}
    {reviewing && audience && <dialog ref={dialog} className={s.campaignReview} role="alertdialog" aria-labelledby="campaign-review" aria-describedby="campaign-count" onCancel={event => { event.preventDefault(); if (!busy) dismissReview(); }}>
      <h2 id="campaign-review">Konfirmasi pengiriman</h2>
      <p id="campaign-count"><strong>{audience.count} penerima</strong> untuk kampanye ini. {audience.excluded > 0 && <>{audience.excluded} alamat yang diblokir atau berhenti berlangganan sudah dikeluarkan.</>}</p>
      {audience.recipients.length > 0 && <details><summary>Lihat daftar alamat</summary><ul className={s.campaignRecipients}>{audience.recipients.map(email => <li key={email}>{email}</li>)}</ul></details>}
      <label className={s.campaignCheck}><input type="checkbox" checked={approved} onChange={event => setApproved(event.target.checked)} disabled={busy || !audience.count} /> Saya sudah memeriksa isi dan daftar pelanggan yang setuju menerima email WUUS.</label>
      {error && <p className={s.error} role="alert">{error}</p>}
      <div className={s.docActions}>
        <button type="button" autoFocus disabled={busy} onClick={dismissReview}>Kembali</button>
        <button type="button" className={s.primary} disabled={busy || !approved || !audience.count || !setup?.enabled || Boolean(error)} onClick={() => void action(selected?.status === 'draft' ? 'sendDirect' : 'send')}><Send size={16} aria-hidden="true" /> {busy ? 'Memproses…' : 'Kirim sekarang'}</button>
      </div>
    </dialog>}
    <section className={s.campaignComposer} aria-labelledby="history-title">
      <div className={s.toolbar}><h2 id="history-title">Riwayat kampanye</h2></div>
      {overview?.campaigns.length === 0 && <div className={s.empty}><Mail size={24} aria-hidden="true" /><p>Belum ada kampanye tersimpan.</p></div>}
      {overview?.campaigns.map(campaign => <button className={s.campaignHistory} key={campaign.id} type="button"
        aria-pressed={selected?.id === campaign.id} disabled={busy}
        onClick={() => { if (!changed || window.confirm('Tinggalkan perubahan draf yang belum disimpan?')) select(campaign); }}>
        <span>{campaign.content.name}</span><span className={s.badge} data-state={campaign.status}>{showStatus(campaign)}</span>
      </button>)}
    </section>
  </div>;
}
