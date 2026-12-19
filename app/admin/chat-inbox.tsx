'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Download, MessagesSquare, RefreshCw } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { ChatConversation, ChatThread } from '@/lib/sales-chat';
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
export function ChatInbox({ session }: { session: Session }) {
  const [threads, setThreads] = useState<ChatConversation[]>([]);
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [text, setText] = useState('');
  const [pending, setPending] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    let active = true;
    void adminRequest(`/api/admin/chat?page=${page}`)
      .then(data => { if (active) { setThreads(data.conversations); setMore(data.hasMore); setError(''); } })
      .catch(failure => { if (active) setError(failure instanceof Error ? failure.message : 'Inbox belum dapat diakses.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session, page]);
  async function load(id?: string) {
    if (busy || pending) return;
    setBusy(true); setError('');
    try {
      const data = await adminRequest(id ? `/api/admin/chat?id=${encodeURIComponent(id)}` : `/api/admin/chat?page=${page}`);
      if (!mounted.current) return;
      if (id) { setThread(data?.conversation ? data : null); if (id !== thread?.conversation.id) setText(''); setNotice(''); }
      else { setThreads(data.conversations); setMore(data.hasMore); }
    } catch (failure) { if (mounted.current) setError(failure instanceof Error ? failure.message : 'Inbox belum dapat diakses.'); }
    finally { if (mounted.current) setBusy(false); }
  }
  async function send(event: FormEvent) {
    event.preventDefault(); if (busy || !thread || !text.trim()) return;
    const last = thread.messages.at(-1); if (last?.role !== 'visitor' && !pending) return;
    const reply = pending ?? { conversationId: thread.conversation.id, requestId: crypto.randomUUID(), replyTo: last!.id, expectedVersion: thread.conversation.version, body: text.trim() };
    setPending(reply); setBusy(true); setError(''); setNotice('');
    try {
      const result = await adminRequest('/api/admin/chat', reply);
      if (!mounted.current) return;
      setPending(null); setText(''); setNotice(`Balasan tersimpan di chat website. Tanda terima: ${result.messageId}. Belum berarti telah dibaca pelanggan.`);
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

  const last = thread?.messages.at(-1);
  const locked = busy || loading || Boolean(pending);
  return <section className={`${s.admin} ${s.embedded}`} aria-label="Inbox pelanggan">
    {error && <p role="alert" className={`${s.notice} ${s.error}`}>{error}</p>}
    {notice && <p role="status" className={s.notice}>{notice}</p>}
    <div className={s.inbox}>
      <aside className={s.threads} aria-label="Daftar percakapan">
        <div className={s.inboxToolbar}>
          <h2>Percakapan</h2>
          <button type="button" aria-label="Perbarui inbox" title="Perbarui inbox" disabled={locked} onClick={() => void load()}><RefreshCw size={16} aria-hidden="true" /></button>
        </div>
        {loading && <p className={s.secondary} role="status">Memuat percakapan…</p>}
        {!loading && !threads.length && !error && <p className={s.secondary}>Belum ada percakapan pada halaman ini.</p>}
        {threads.map((item, index) => <button key={item.id} type="button" disabled={locked} aria-pressed={thread?.conversation.id === item.id}
          className={thread?.conversation.id === item.id ? s.selected : ''} onClick={() => void load(item.id)}>
          <strong>Percakapan {page * 50 + index + 1}</strong>
          <span>{item.status === 'waiting' ? 'Menunggu balasan' : 'Sudah dibalas'}</span>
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
        <div className={s.messages}>{thread.messages.map(item => <article key={item.id} className={item.role === 'team' ? s.mine : s.theirs}>
          <span>{item.role === 'visitor' ? 'Pelanggan' : 'Tim WUUS'}</span>
          <p>{item.body}</p>
          <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', timeZoneName: 'short' })}</time>
        </article>)}</div>
        <form onSubmit={send}>
          <label htmlFor="chat-admin-reply">Balasan tim</label>
          <textarea id="chat-admin-reply" maxLength={2000} value={text} onChange={event => setText(event.target.value)} readOnly={Boolean(pending)} disabled={!pending && last?.role !== 'visitor'} />
          <div className={s.actions}>
            <span className={s.secondary}>{last?.role === 'visitor' || pending ? 'Balasan tampil di chat website.' : 'Menunggu pesan berikutnya dari pelanggan.'}</span>
            <button disabled={busy || !text.trim() || (!pending && last?.role !== 'visitor')}>{busy ? 'Menyimpan…' : pending ? 'Periksa kiriman yang sama' : 'Kirim balasan'}</button>
          </div>
        </form>
      </> : <div className={s.inboxEmpty}><MessagesSquare size={28} aria-hidden="true" /><p>{threads.length ? 'Pilih percakapan untuk membaca dan membalas pesan.' : 'Pesan dari chat website akan tampil di sini.'}</p></div>}</section>
    </div>
  </section>;
}
