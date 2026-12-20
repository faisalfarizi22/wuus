'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Archive, ArrowUpRight, ClipboardList, Inbox, LayoutDashboard, LogOut, Mail, Users } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { BrandArtwork } from '@/components/marketing/brand-artwork';
import { supabase } from '@/lib/supabase';
import { ChatInbox } from './chat-inbox';
import { ClientDashboard } from './client-dashboard';
import { EmailCampaignPanel } from './email-campaign-panel';
import { InquiryArchive } from './inquiry-archive';
import s from './clients.module.css';

const sections = {
  summary: { label: 'Ringkasan', Icon: LayoutDashboard, description: 'Lihat pekerjaan yang menunggu perhatian dan nilai proyek berjalan.' },
  clients: { label: 'Klien dan proyek', Icon: Users, description: 'Pantau tahap proyek, catatan SPIN, dan dokumen klien.' },
  inquiries: { label: 'Permintaan masuk', Icon: ClipboardList, description: 'Tinjau permintaan dari website sebelum memulai diskusi SPIN.' },
  inbox: { label: 'Pesan pelanggan', Icon: Inbox, description: 'Baca dan balas pesan dari chat website.' },
  campaigns: { label: 'Kampanye email', Icon: Mail, description: 'Susun email, kirim uji coba, dan tinjau penerima sebelum mengirim ke pelanggan.' },
  archive: { label: 'Arsip formulir', Icon: Archive, description: 'Lihat riwayat formulir, status arsip, dan notifikasi email Owner.' },
};
type Section = keyof typeof sections;

export function OwnerDashboard({ tab, clientId, campaignId, followUp = false }: { tab?: string | string[]; clientId?: string; campaignId?: string; followUp?: boolean }) {
  const initialSection = clientId || followUp ? 'clients'
    : typeof tab === 'string' && Object.hasOwn(sections, tab) ? tab as Section : 'summary';
  const [session, setSession] = useState<Session | null>();
  const [verifiedUser, setVerifiedUser] = useState('');
  const [screen, setScreen] = useState<'login' | 'forgot' | 'recovery'>('login');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'PASSWORD_RECOVERY') {
        setScreen('recovery');
        setError('');
        setNotice('');
      }
      if (event === 'SIGNED_OUT') {
        setVerifiedUser('');
        setScreen('login');
      }
      setSession(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20_000)]);
        const response = await fetch('/api/admin/session', {
          cache: 'no-store', signal, headers: { Authorization: `Bearer ${session.access_token}` },
        });
        if (controller.signal.aborted) return;
        setVerifiedUser(response.ok ? session.user.id : '');
        if (!response.ok) setError(response.status === 403
          ? 'Akun ini belum memiliki akses Owner WUUS.'
          : 'Akses Owner belum dapat diverifikasi. Coba masuk kembali.');
        else setError('');
      } catch {
        if (!controller.signal.aborted) {
          setVerifiedUser('');
          setError('Akses Owner belum dapat diperiksa. Coba masuk kembali.');
        }
      }
    })();
    return () => controller.abort();
  }, [session]);

  function switchScreen(next: 'login' | 'forgot') {
    setScreen(next);
    setError('');
    setNotice('');
  }

  async function authSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get('password') ?? '');
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (screen === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: new URL('/admin', window.location.origin).href,
        });
        if (error?.status === 429) throw new Error('Permintaan terlalu sering. Tunggu beberapa menit sebelum mencoba lagi.');
        if (error && (error.status ?? 500) >= 500) throw new Error('Layanan email pemulihan sedang tidak tersedia.');
        setNotice('Jika alamat terdaftar dan pengiriman tersedia, tautan pemulihan akan masuk ke email Anda. Periksa juga folder spam.');
      } else if (screen === 'recovery') {
        if (password !== fields.get('confirmation')) throw new Error('Kedua kata sandi harus sama.');
        const updated = await supabase.auth.updateUser({ password });
        if (updated.error) throw new Error('Kata sandi belum berhasil diubah. Gunakan kata sandi baru atau minta tautan pemulihan lagi.');
        const logout = await supabase.auth.signOut({ scope: 'local' });
        if (logout.error) {
          setScreen('login');
          setNotice('Kata sandi sudah diperbarui. Anda masih masuk pada perangkat ini.');
        } else {
          setNotice('Kata sandi sudah diperbarui. Silakan masuk dengan kata sandi baru.');
        }
        form.reset();
      } else {
        const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (result.error) throw new Error('Belum berhasil masuk. Periksa email dan kata sandi, atau gunakan pemulihan akun.');
        form.reset();
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Permintaan belum berhasil. Silakan coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await supabase.auth.signOut({ scope: 'local' });
      if (result.error) setError('Belum berhasil keluar. Silakan coba lagi.');
    } catch {
      setError('Belum berhasil keluar. Silakan coba lagi.');
    } finally { setBusy(false); }
  }

  if (session === undefined) return <main className={s.login} role="status">Memeriksa sesi…</main>;
  const verified = Boolean(session && session.user.id === verifiedUser);
  if (session && verified && screen !== 'recovery') {
    return <DashboardPanels key={session.user.id + ':' + (clientId ?? '') + ':' + (campaignId ?? '') + ':' + followUp} {...{ session, initialSection, clientId, campaignId, followUp, busy, error, notice, logout }} />;
  }

  if (session && !verified) return <main className={s.login}>
    <div className={s.signin}>
      <Link href="/" className={s.brand} aria-label="Beranda WUUS"><BrandArtwork /></Link>
      <h1>Akses Owner</h1>
      {error ? <p className={s.error} role="alert">{error}</p> : <p role="status">Memeriksa akses…</p>}
      <button type="button" disabled={busy} onClick={() => void logout()}>Keluar</button>
    </div>
  </main>;

  const recovering = session && screen === 'recovery';
  const forgot = !recovering && screen === 'forgot';
  return <main className={s.login}>
    <form className={s.signin} onSubmit={authSubmit}>
      <Link href="/" className={s.brand} aria-label="Beranda WUUS"><BrandArtwork /></Link>
      <h1>{recovering ? 'Buat kata sandi baru' : forgot ? 'Pulihkan akun Owner' : 'Masuk ke dashboard WUUS'}</h1>
      {forgot && <p>Masukkan email akun Owner WUUS untuk meminta tautan pemulihan.</p>}
      {!recovering && <label>Email<input name="email" type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required /></label>}
      {!forgot && <label>{recovering ? 'Kata sandi baru' : 'Kata sandi'}<input key={screen} name="password" type="password" autoComplete={recovering ? 'new-password' : 'current-password'} minLength={recovering ? 12 : undefined} required /></label>}
      {recovering && <label>Ulangi kata sandi baru<input name="confirmation" type="password" autoComplete="new-password" minLength={12} required /></label>}
      {error && <p className={s.error} role="alert">{error}</p>}
      {notice && <p className={s.notice} role="status">{notice}</p>}
      <button type="submit" className={s.primary} disabled={busy}>{busy ? 'Memproses…' : recovering ? 'Simpan kata sandi baru' : forgot ? 'Kirim tautan pemulihan' : 'Masuk'}</button>
      {recovering
        ? <button type="button" disabled={busy} onClick={() => void logout()}>Batalkan dan keluar</button>
        : <button type="button" className={s.textButton} disabled={busy} onClick={() => switchScreen(forgot ? 'login' : 'forgot')}>
          {forgot ? 'Kembali ke halaman masuk' : 'Lupa kata sandi?'}
        </button>}
    </form>
  </main>;
}

type Summary = { contacts: number; inquiries: number; followUps: number; waitingChat: number | null; pipeline: Record<string, number> };

function DashboardPanels({ session, initialSection, clientId, campaignId, followUp, busy, error, notice, logout }: {
  session: Session; initialSection: Section; clientId?: string; campaignId?: string; followUp: boolean; busy: boolean; error: string; notice: string; logout: () => Promise<void>;
}) {
  const [section, setSection] = useState(initialSection);
  const [visited, setVisited] = useState<Partial<Record<Section, boolean>>>({ [initialSection]: true });
  const heading = useRef<HTMLHeadingElement>(null);
  const [summary, setSummary] = useState<Summary>();
  const [summaryError, setSummaryError] = useState('');
  const [revision, setRevision] = useState(0);
  const [target, setTarget] = useState(clientId);
  const [due, setDue] = useState(followUp);
  const [campaignFilter, setCampaignFilter] = useState(initialSection === 'clients' ? campaignId : undefined);
  const refresh = () => setRevision(previous => previous + 1);
  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/admin/summary', { cache: 'no-store', signal: controller.signal, headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        if (controller.signal.aborted) return;
        setSummary(result);
        setSummaryError('');
      })
      .catch(failure => {
        if (controller.signal.aborted) return;
        setSummary(undefined);
        setSummaryError(failure.message);
      });
    return () => controller.abort();
  }, [session, revision, section]);

  function show(next: Section, id?: string, dueOnly = false) {
    if (next === section && !id && !dueOnly && !target && !due && !campaignFilter) return;
    setCampaignFilter(undefined);
    setTarget(id);
    setDue(dueOnly);
    setSection(next);
    setVisited(previous => ({ ...previous, [next]: true }));
    const params = new URLSearchParams();
    if (id) params.set('client', id);
    else if (next !== 'summary') params.set('tab', next);
    if (dueOnly) params.set('followUp', 'due');
    window.history.replaceState(null, '', params.size ? '/admin?' + params : '/admin');
    window.scrollTo(0, 0);
    window.requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }

  return <div className={s.admin}>
    <aside className={s.sidebar}>
      <div className={s.sidebarBrand}>
        <Link href="/admin" className={s.brand} aria-label="Dashboard WUUS"><BrandArtwork /></Link>
        <button className={s.mobileLogout} type="button" disabled={busy} onClick={() => void logout()} aria-label="Keluar"><LogOut size={18} aria-hidden="true" /></button>
      </div>
      <nav className={s.sections} aria-label="Bagian dashboard">
        {(Object.keys(sections) as Section[]).map(key => {
          const { label, Icon } = sections[key];
          const count = key === 'inquiries' ? summary?.inquiries : key === 'inbox' ? summary?.waitingChat : 0;
          return <button key={key} type="button" aria-current={section === key ? 'page' : undefined} onClick={() => show(key)}><Icon size={18} aria-hidden="true" /> {label}{Boolean(count) && <span className={s.navCount} aria-label={`${count} menunggu`}>{count}</span>}</button>;
        })}
      </nav>
      <div className={s.sidebarFooter}>
        <Link href="/">Buka website <ArrowUpRight size={16} aria-hidden="true" /></Link>
        <button type="button" disabled={busy} onClick={() => void logout()}><LogOut size={16} aria-hidden="true" /> Keluar</button>
      </div>
    </aside>
    <main className={s.main}>
      <div className={s.shell}>
        <header className={s.header}>
          <h1 ref={heading} tabIndex={-1}>{sections[section].label}</h1>
          <p>{sections[section].description}</p>
        </header>
        {error && <p className={s.error} role="alert">{error}</p>}
        {notice && <p className={s.notice} role="status">{notice}</p>}
        {section === 'summary' && <section className={s.workspace}>
          <div className={s.toolbar}><h2>Perlu ditindaklanjuti</h2><button type="button" onClick={refresh}>Perbarui ringkasan</button></div>
          {summaryError && <p className={s.error} role="alert">{summaryError}</p>}
          <div className={s.summaryCards}>
            <button type="button" onClick={() => show('inquiries')}><strong>{summary?.inquiries ?? '—'}</strong> Permintaan menunggu</button>
            <button type="button" onClick={() => show('inbox')}><strong>{summary?.waitingChat ?? '—'}</strong> Pesan belum dibalas</button>
            <button type="button" onClick={() => show('clients', undefined, true)}><strong>{summary?.followUps ?? '—'}</strong> Tindak lanjut jatuh tempo</button>
            <button type="button" onClick={() => show('clients')}><strong>{summary?.contacts ?? '—'}</strong> Total kontak</button>
          </div>
          <h2>Nilai proposal dan proyek aktif</h2>
          {summary && <p>{Object.entries(summary.pipeline).map(([currency, amount]) =>
            new Intl.NumberFormat('id-ID', { style: 'currency', currency }).format(amount)).join(' · ') || 'Belum ada proposal atau proyek aktif.'}</p>}
        </section>}
        <div hidden={section !== 'clients'}>{visited.clients && <ClientDashboard key={target ?? (due ? 'due' : campaignFilter ?? 'list')} session={session} active={section === 'clients'} clientId={target} campaignId={campaignFilter} due={due} onChanged={refresh} onContact={id => show('clients', id)} />}</div>
        <div hidden={section !== 'inquiries'}>{visited.inquiries && <ClientDashboard session={session} inquiries active={section === 'inquiries'} onChanged={refresh} onContact={id => show('clients', id)} />}</div>
        <div hidden={section !== 'inbox'}>{visited.inbox && <ChatInbox session={session} onChanged={refresh} onContact={id => show('clients', id)} />}</div>
        <div hidden={section !== 'campaigns'}>{visited.campaigns && <EmailCampaignPanel session={session} />}</div>
        <div hidden={section !== 'archive'}>{visited.archive && <InquiryArchive session={session} active={section === 'archive'} />}</div>
      </div>
    </main>
  </div>;
}
