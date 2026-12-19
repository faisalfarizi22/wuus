'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { INQUIRY_STATUSES, type InquiryStatus } from '@/lib/inquiry';
import s from './clients.module.css';

type Inquiry = {
  id: number | string; request_id: string | null; hotel_name: string; website_url: string; contact_name: string;
  email: string; notes: string | null; status: InquiryStatus; created_at: string;
  source: string | null; request_type: string | null; consent_at: string | null;
};
const labels: Record<InquiryStatus, string> = {
  new: 'Baru', audit_prepared: 'Audit siap', review_sent: 'Hasil review dikirim', won: 'Menjadi klien', archived: 'Diarsipkan',
};

function safeLink(value: string) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined; }
  catch { return undefined; }
}

async function adminRequest(session: Session, method = 'GET', body?: unknown, path = '/api/admin/inquiries') {
  const response = await fetch(path, {
    method, cache: 'no-store', signal: AbortSignal.timeout(path.includes('/notifications') ? 60_000 : 20_000),
    headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Permintaan gagal. Silakan coba lagi.');
  return result;
}

function NotificationPanel({ session }: { session: Session }) {
  const [health, setHealth] = useState<{ configured: boolean; counts: Record<string, number> }>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const load = () => void adminRequest(session, 'GET', undefined, '/api/admin/notifications')
      .then(result => { if (active) { setHealth(result); setMessage(''); } })
      .catch(() => { if (active) setMessage('Status notifikasi belum tersedia. Periksa daftar permintaan dan inbox.'); });
    load();
    const interval = setInterval(load, 60_000);
    return () => { active = false; clearInterval(interval); };
  }, [session]);
  async function retry() {
    setBusy(true);
    try {
      const result = await adminRequest(session, 'POST', undefined, '/api/admin/notifications');
      setMessage(result.configured ? `${result.accepted} diterima layanan email dan ${result.retryPending} menunggu percobaan ulang. Periksa email Owner untuk memastikan penerimaan.` : 'Sambungkan layanan email untuk mencoba kembali. Data permintaan tersimpan.');
      setHealth(await adminRequest(session, 'GET', undefined, '/api/admin/notifications'));
    } catch { setMessage('Percobaan ulang belum tersedia. Data permintaan tersimpan.'); }
    finally { setBusy(false); }
  }
  return <aside className="border rounded-xl bg-white p-4 space-y-2 text-sm" aria-label="Status notifikasi Owner">
    {health && <p>{health.configured ? 'Layanan email tersambung' : 'Layanan email belum tersambung'} · Antrean {health.counts.pending} · Diproses {health.counts.processing} · Diterima penyedia {health.counts.sent} · Perlu dicek {health.counts.failed}</p>}
    <p className="text-slate-600">Periksa riwayat pengiriman sebelum mencoba ulang notifikasi yang gagal.</p>
    <button onClick={retry} disabled={busy || !health?.configured} className="underline disabled:opacity-50">{busy ? 'Memproses…' : 'Coba ulang notifikasi (maksimal 5)'}</button>
    {message && <p role="status">{message}</p>}
  </aside>;
}

export function InquiryArchive({ session, active }: { session: Session; active: boolean }) {
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const requestVersion = useRef(0);
  const invalidate = useCallback(() => { requestVersion.current++; }, []);

  const refresh = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError('');
    try {
      const result = await adminRequest(session, 'GET', undefined, `/api/admin/inquiries?page=${page}`);
      if (version !== requestVersion.current) return;
      setInquiries(result.inquiries);
      setHasMore(result.hasMore);
    } catch (failure) {
      if (version !== requestVersion.current) return;
      setInquiries([]);
      setError(failure instanceof Error ? failure.message : 'Arsip belum dapat dimuat.');
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [page, session]);

  useEffect(() => {
    if (!active) return;
    const scheduled = window.setTimeout(() => void refresh(), 0);
    return () => {
      clearTimeout(scheduled);
      invalidate();
    };
  }, [active, refresh, invalidate]);

  async function changeStatus(id: Inquiry['id'], status: InquiryStatus) {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await adminRequest(session, 'PATCH', { id: String(id), status });
      setInquiries(items => items.map(item => item.id === id ? { ...item, status } : item));
      setNotice('Status arsip tersimpan.');
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Status arsip belum berhasil disimpan.'); }
    finally { setBusy(false); }
  }

  async function copyDraft(inquiry: Inquiry) {
    try {
      await navigator.clipboard.writeText(`Subject: Your website review for ${inquiry.hotel_name}\n\nHi ${inquiry.contact_name},\n\nThanks for requesting a review. Here are the findings:\n[Add the verified findings and review link before sending.]\n\nIf useful, WUUS can send a fixed-scope proposal.\n\nWUUS · https://webuntukusaha.com/hospitality`);
      setNotice('Draf disalin. Tambahkan temuan sebelum mengirim.');
    } catch { setError('Gagal menyalin draf. Siapkan balasan di aplikasi email.'); }
  }

  const visible = inquiries.filter(item => (filter === 'all' || item.status === filter)
    && [item.hotel_name, item.contact_name, item.email, item.website_url, item.request_id].some(value => value?.toLowerCase().includes(query.toLowerCase())));
  return <section className={s.workspace} aria-labelledby="archive-list-title">
    <div className={s.toolbar}>
      <h2 id="archive-list-title">Riwayat permintaan</h2>
      <button type="button" disabled={loading || busy} onClick={refresh}>Perbarui</button>
    </div>
    <details className={s.documents}><summary>Notifikasi email Owner</summary>{active && <NotificationPanel session={session} />}</details>
    {error && <p role="alert" className={s.error}>{error}</p>}
    {notice && <p role="status" className={s.notice}>{notice}</p>}
    <div className={s.filters}>
      <label>Cari di halaman ini<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Bisnis, kontak, atau nomor referensi" /></label>
      <label>Status arsip<select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Semua status</option>{INQUIRY_STATUSES.map(status => <option key={status} value={status}>{labels[status]}</option>)}</select></label>
    </div>
    {loading && <p role="status" className={s.empty}>Memuat arsip…</p>}
    {!loading && !error && visible.length === 0 && <p className={s.empty}>{query || filter !== 'all' ? 'Tidak ada permintaan yang cocok.' : 'Belum ada permintaan pada halaman ini.'}</p>}
    <div className={s.clientList}>
      {visible.map(inquiry => <article key={inquiry.id} className={s.client}>
        <div className={s.row}>
          <div><h3>{inquiry.hotel_name}</h3><p>{inquiry.contact_name} · {new Date(inquiry.created_at).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium' })}</p></div>
          <span className={s.badge}>{labels[inquiry.status || 'new']}</span>
        </div>
        <div className={s.clientDetails}>
          {inquiry.email && <p><a href={`mailto:${encodeURIComponent(inquiry.email)}`}>{inquiry.email}</a></p>}
          {safeLink(inquiry.website_url) ? <p><a href={safeLink(inquiry.website_url)} target="_blank" rel="noreferrer">{inquiry.website_url}</a></p> : <p>{inquiry.website_url}</p>}
          {inquiry.notes && <p className={s.original}>{inquiry.notes}</p>}
          {inquiry.request_id && <p>Referensi {inquiry.request_id}</p>}
          <p>{inquiry.consent_at ? `Persetujuan formulir dicatat ${new Date(inquiry.consent_at).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium' })}` : 'Persetujuan formulir lama belum tercatat.'}</p>
          <label className={s.stage}>Status arsip<select value={inquiry.status || 'new'} disabled={busy} onChange={event => void changeStatus(inquiry.id, event.target.value as InquiryStatus)}>{INQUIRY_STATUSES.map(status => <option key={status} value={status}>{labels[status]}</option>)}</select></label>
          {inquiry.source !== 'umkm' && <div className={s.docActions}><button onClick={() => void copyDraft(inquiry)}>Salin draf balasan audit</button></div>}
        </div>
      </article>)}
    </div>
    <div className={s.pagination}>
      <button type="button" disabled={page === 0 || loading || busy} onClick={() => { setLoading(true); setInquiries([]); setPage(value => value - 1); }}>Sebelumnya</button>
      <span>Halaman {page + 1}</span>
      <button type="button" disabled={!hasMore || loading || busy} onClick={() => { setLoading(true); setInquiries([]); setPage(value => value + 1); }}>Berikutnya</button>
    </div>
  </section>;
}
