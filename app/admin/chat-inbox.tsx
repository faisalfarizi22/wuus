'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Download, MessagesSquare, RefreshCw } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { ChatConversation, ChatThread } from '@/lib/sales-chat';
import { ManualClient } from './client-dashboard';
import adminStyles from './clients.module.css';
import s from '@/components/sales-chat/sales-chat.module.css';

async function adminRequest(path: string, body?: unknown) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('Silakan masuk kembali.');
  const response = await fetch(path, { method: body ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(20_000), headers: { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Inbox belum dapat diakses.');
  return result;
}
type Reply = { conversationId: string; requestId: string; replyTo: string; expectedVersion: number; body: string };
const quickReplies = [
  ['Tanya kebutuhan', 'Terima kasih sudah menghubungi WUUS. Bisa ceritakan kebutuhan usaha Anda dan bagian yang ingin dibantu?'],
  ['Minta konteks website', 'Kalau usaha Anda sudah memiliki website, boleh kirim tautannya dan ceritakan bagian yang ingin diperbaiki?'],
];
export function ChatInbox({ session, onChanged, onContact }: { session: Session; onChanged: () => void; onContact: (id: string) => void }) {
  const [threads, setThreads] = useState<ChatConversation[]>([]);
  const [thread, setThread] = useState<(ChatThread & { clientId?: string | number | null }) | null>(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [text, setText] = useState('');
  const [pending, setPending] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const mounted = useRef(false);
  const listPath = `/api/admin/chat?page=${page}&status=${filter}` +
    (/^[0-9a-f-]{36}$/i.test(search.trim()) ? '&conversation=' + encodeURIComponent(search.trim()) : '');
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    let active = true;
    void adminRequest(listPath)
      .then(data => { if (active) { setThreads(data.conversations); setMore(data.hasMore); setError(''); } })
      .catch(failure => { if (active) setError(failure instanceof Error ? failure.message : 'Inbox belum dapat diakses.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session, listPath]);
  async function load(id?: string) {
    if (busy || pending) return;
    setBusy(true); setError('');
    try {
      const data = await adminRequest(id ? `/api/admin/chat?id=${encodeURIComponent(id)}` : listPath);
      if (!mounted.current) return;
      if (id) { setThread(data?.conversation ? data : null); if (id !== thread?.conversation.id) setText(''); setNotice(''); }
      else { setThreads(data.conversations); setMore(data.hasMore); }
    } catch (failure) { if (mounted.current) setError(failure instanceof Error ? failure.message : 'Inbox belum dapat diakses.'); }
    finally { if (mounted.current) setBusy(false); }
  }
  async function send(event: FormEvent) {
    event.preventDefault(); if (busy || !thread || thread.conversation.resolved_at || !text.trim()) return;
    const last = thread.messages.at(-1); if (last?.role !== 'visitor' && !pending) return;
    const reply = pending ?? { conversationId: thread.conversation.id, requestId: crypto.randomUUID(), replyTo: last!.id, expectedVersion: thread.conversation.version, body: text.trim() };
    setPending(reply); setBusy(true); setError(''); setNotice('');
    try {
      const result = await adminRequest('/api/admin/chat', reply);
      if (!mounted.current) return;
      setPending(null); setText(''); setNotice(`Balasan tersimpan di chat website. Tanda terima: ${result.messageId}. Belum berarti telah dibaca pelanggan.`);
      setThreads(previous => previous.flatMap(item => item.id !== reply.conversationId ? [item]
        : filter === 'waiting' ? [] : [{ ...item, status: 'replied' }]));
      onChanged();
      try { const data = await adminRequest(`/api/admin/chat?id=${reply.conversationId}`); if (mounted.current) setThread(data); } catch { /* Keep the confirmed receipt. */ }
    } catch (failure) {
      if (!mounted.current) return;
      const message = failure instanceof Error ? failure.message : 'Balasan belum terkonfirmasi. Coba ulangi balasan yang sama.';
      // A definite 409 has no new write. Keep the draft, but force a new read and review.
      if (message.startsWith('Percakapan berubah.')) { setPending(null); setNotice('Draft belum dikirim. Salin draft, lalu perbarui percakapan dan periksa pesan terbaru.'); }
      setError(message);
    } finally { if (mounted.current) setBusy(false); }
  }
  function exportThread() {
    if (!thread) return;
    const blob = new Blob([JSON.stringify({ ...thread, exportedAt: new Date().toISOString(), instruction: 'Maya: tinjau seluruh konteks. Balasan wajib memakai conversationId, replyTo pesan visitor terakhir, expectedVersion, requestId baru dan body. Tidak ada outreach atau pengiriman kanal lain.' }, null, 2)], { type: 'application/json' });
    const href = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = href; a.download = `wuus-chat-${thread.conversation.id}.json`; a.click(); URL.revokeObjectURL(href);
  }
  function changePage(next: number) {
    setLoading(true);
    setThreads([]);
    setPage(next);
  }

  async function saveContact(body: object) {
    if (!thread || busy || pending) return false;
    setBusy(true);
    setError('');
    try {
      const result = await adminRequest('/api/admin/chat', { ...body, action: 'saveContact', conversationId: thread.conversation.id });
      setThread({ ...thread, clientId: result.clientId });
      onChanged();
      setNotice('Kontak dari percakapan sudah tersimpan.');
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Kontak belum berhasil disimpan.');
      return false;
    } finally { setBusy(false); }
  }

  async function setResolved() {
    if (!thread || locked) return;
    const resolved = !thread.conversation.resolved_at;
    if (resolved && !window.confirm('Tandai percakapan ini selesai? Pesan baru akan membukanya kembali.')) return;
    setBusy(true);
    setError('');
    try {
      const result = await adminRequest('/api/admin/chat', {
        action: 'resolve', conversationId: thread.conversation.id, expectedVersion: thread.conversation.version, resolved,
      });
      setThread({ ...thread, conversation: { ...thread.conversation, resolved_at: result.resolved_at } });
      setThreads(previous => previous.filter(item => item.id !== thread.conversation.id));
      setNotice(resolved ? 'Percakapan ditandai selesai.' : 'Percakapan dibuka kembali.');
      onChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Status percakapan belum tersimpan.');
    } finally { setBusy(false); }
  }

  const last = thread?.messages.at(-1);
  const locked = busy || loading || Boolean(pending);
  return <section className={`${s.admin} ${s.embedded}`} aria-label="Pesan pelanggan">
    {error && <p role="alert" className={`${s.notice} ${s.error}`}>{error}</p>}
    {notice && <p role="status" className={s.notice}>{notice}</p>}
    <div className={s.inbox}>
      <aside className={s.threads} aria-label="Daftar percakapan">
        <div className={s.inboxToolbar}>
          <h2>Percakapan</h2>
          <button type="button" aria-label="Perbarui inbox" title="Perbarui inbox" disabled={locked} onClick={() => void load()}><RefreshCw size={16} aria-hidden="true" /></button>
        </div>
        <label>Status percakapan<select value={filter} disabled={locked} onChange={event => { setFilter(event.target.value); changePage(0); }}>
          <option value="all">Percakapan terbuka</option><option value="waiting">Menunggu balasan</option><option value="replied">Sudah dibalas</option><option value="resolved">Selesai</option>
        </select></label>
        <label>Nomor referensi<input value={search} maxLength={36} onChange={event => {
          setSearch(event.target.value);
          setPage(0);
        }} placeholder="Tempel ID percakapan" /></label>
        {loading && <p className={s.secondary} role="status">Memuat percakapan…</p>}
        {!loading && !threads.length && !error && <p className={s.secondary}>Belum ada percakapan pada halaman ini.</p>}
        {threads.map((item, index) => <button key={item.id} type="button" disabled={locked} aria-pressed={thread?.conversation.id === item.id}
          className={thread?.conversation.id === item.id ? s.selected : ''} onClick={() => void load(item.id)}>
          <strong>Percakapan {page * 50 + index + 1}</strong>
          <span>{item.resolved_at ? 'Selesai' : item.status === 'waiting' ? 'Menunggu balasan' : 'Sudah dibalas'}</span>
          <span>{new Date(item.updated_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', timeZoneName: 'short' })}</span>
        </button>)}
        {(page > 0 || more) && <div className={s.actions}>
          <button type="button" disabled={!page || locked} onClick={() => changePage(page - 1)}>Sebelumnya</button>
          <button type="button" disabled={!more || locked} onClick={() => changePage(page + 1)}>Berikutnya</button>
        </div>}
      </aside>
      <section className={s.detail} aria-label="Isi percakapan">{thread ? <>
        <div className={s.inboxToolbar}>
          <h2>Isi percakapan</h2>
          <div className={s.inboxControls}>
            <button type="button" aria-label="Perbarui percakapan" title="Perbarui percakapan" disabled={locked} onClick={() => void load(thread.conversation.id)}><RefreshCw size={16} aria-hidden="true" /></button>
            <button type="button" aria-label="Unduh percakapan" title="Unduh percakapan" onClick={exportThread}><Download size={16} aria-hidden="true" /></button>
          </div>
        </div>
        <div className={adminStyles.workspace}>
          <p>Referensi <code>{thread.conversation.id}</code></p>
          <button type="button" disabled={locked} onClick={() => void setResolved()}>{thread.conversation.resolved_at ? 'Buka kembali percakapan' : 'Tandai selesai'}</button>
          {thread.clientId ? <button type="button" onClick={() => onContact(String(thread.clientId))}>Buka kontak terkait</button>
            : <ManualClient key={thread.conversation.id} busy={locked} source="Chat website" onSave={saveContact} />}
        </div>
        <div className={s.messages}>{thread.messages.map(item => <article key={item.id} className={item.role === 'team' ? s.mine : s.theirs}>
          <span>{item.role === 'visitor' ? 'Pelanggan' : 'Tim WUUS'}</span>
          <p>{item.body}</p>
          <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', timeZoneName: 'short' })}</time>
        </article>)}</div>
        <form onSubmit={send}>
          <label htmlFor="chat-admin-reply">Balasan tim</label>
          {last?.role === 'visitor' && !pending && !thread.conversation.resolved_at && <details className={adminStyles.documents}>
            <summary>Contoh balasan</summary>
            <div className={adminStyles.docActions}>{quickReplies.map(([label, reply]) => <button type="button" key={label} onClick={() => setText(current => current ? current + '\n\n' + reply : reply)} disabled={busy || text.length + reply.length + (text ? 2 : 0) > 2000}>{label}</button>)}</div>
          </details>}
          <textarea id="chat-admin-reply" maxLength={2000} value={text} onChange={event => setText(event.target.value)} readOnly={Boolean(pending)} disabled={Boolean(thread.conversation.resolved_at) || !pending && last?.role !== 'visitor'} />
          <div className={s.replyActions}>
            <span className={s.secondary}>{thread.conversation.resolved_at ? 'Percakapan selesai.' : last?.role === 'visitor' || pending ? 'Balasan tampil di chat website.' : 'Menunggu pesan berikutnya dari pelanggan.'}</span>
            <button disabled={busy || Boolean(thread.conversation.resolved_at) || !text.trim() || (!pending && last?.role !== 'visitor')}>{busy ? 'Menyimpan…' : pending ? 'Periksa kiriman yang sama' : 'Kirim balasan'}</button>
          </div>
        </form>
      </> : <div className={s.inboxEmpty}><MessagesSquare size={28} aria-hidden="true" /><p>{threads.length ? 'Pilih percakapan untuk membaca dan membalas pesan.' : 'Pesan dari chat website akan tampil di sini.'}</p></div>}</section>
    </div>
  </section>;
}
