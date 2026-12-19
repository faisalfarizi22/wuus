import { requireOwner, serviceClient } from '@/lib/inquiry-server';
import { jsonResponse, RequestError } from '@/lib/inquiry';
import { jakartaDate } from '@/lib/client-documents';

export async function GET(request: Request) {
  try {
    await requireOwner(request);
    const db = serviceClient();
    const [sales, chat] = await Promise.all([
      db.rpc('wuus_dashboard_summary', { p_today: jakartaDate() }),
      db.from('wuus_chat_conversations').select('id', { head: true, count: 'exact' }).gt('version', 0).eq('status', 'waiting').is('resolved_at', null),
    ]);
    if (sales.error) throw new Error('Sales summary unavailable');
    return jsonResponse({ ...sales.data, waitingChat: chat.error ? null : chat.count });
  } catch (error) {
    return error instanceof RequestError ? jsonResponse({ error: error.message }, error.status)
      : jsonResponse({ error: 'Ringkasan belum tersedia. Periksa SQL dashboard terbaru.' }, 503);
  }
}
