import { jsonResponse, readJson, RequestError } from '@/lib/inquiry';
import { requireOwner, serviceClient } from '@/lib/inquiry-server';
import { chatPage, chatUuid, validateChatReply } from '@/lib/sales-chat';
import { chatFailure, chatRpc, checkChatResult } from '@/lib/sales-chat-server';
import { record, validateClient } from '@/lib/client-workspace';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    await requireOwner(request);
    const params = new URL(request.url).searchParams;
    if (params.has('id')) {
      const id = chatUuid(params.get('id'));
      const db = serviceClient();
      const [thread, contact, resolution] = await Promise.all([
        chatRpc('admin_read_wuus_chat', { p_conversation_id: id }),
        db.from('hospitality_inquiries').select('id').eq('request_id', id).eq('source', 'chat').maybeSingle(),
        db.from('wuus_chat_conversations').select('resolved_at,version').eq('id', id).maybeSingle(),
      ]);
      if (contact.error) throw new Error('Contact unavailable');
      return jsonResponse({ ...thread,
        ...(thread?.conversation && resolution.data && resolution.data.version === thread.conversation.version
          ? { conversation: { ...thread.conversation, resolved_at: resolution.data.resolved_at } } : {}),
        clientId: contact.data?.id ?? null,
      });
    }
    const page = chatPage(params.get('page'));
    const status = params.get('status');
    const query = serviceClient().from('wuus_chat_conversations').select('id,version,status,created_at,updated_at,resolved_at').gt('version', 0);
    if (status === 'waiting' || status === 'replied') query.eq('status', status);
    if (status === 'resolved') query.not('resolved_at', 'is', null);
    else query.is('resolved_at', null);
    const id = params.get('conversation');
    if (id) query.eq('id', chatUuid(id));
    const { data, error } = await query.order('updated_at', { ascending: false }).order('id').range(page * 50, page * 50 + 50);
    if (error) throw new Error('Unavailable');
    return jsonResponse({ conversations: (data ?? []).slice(0, 50), hasMore: (data?.length ?? 0) > 50, page });
  } catch (error) { return chatFailure(error); }
}
export async function POST(request: Request) {
  try {
    await requireOwner(request);
    const body = record(await readJson(request));
    if (body.action === 'resolve') {
      const id = chatUuid(body.conversationId);
      if (typeof body.resolved !== 'boolean' || typeof body.expectedVersion !== 'number' ||
        !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 1) throw new RequestError('Status percakapan tidak valid.');
      const { data, error } = await serviceClient().from('wuus_chat_conversations')
        .update({ resolved_at: body.resolved ? new Date().toISOString() : null })
        .eq('id', id).eq('version', body.expectedVersion).select('resolved_at').maybeSingle();
      if (error) throw new Error('Chat resolution unavailable');
      if (!data) throw new RequestError('Percakapan berubah. Muat ulang sebelum mengubah status.', 409);
      return jsonResponse(data);
    }
    if (body.action === 'saveContact') {
      const id = chatUuid(body.conversationId);
      const thread = await chatRpc('admin_read_wuus_chat', { p_conversation_id: id });
      if (!thread?.conversation?.version) return jsonResponse({ error: 'Percakapan tidak ditemukan.' }, 404);
      const input = validateClient({ ...body, requestId: id, channel: 'Chat website' });
      const db = serviceClient();
      const { data, error } = await db.from('hospitality_inquiries').insert({ ...input, source: 'chat' }).select('id').single();
      if (!error) return jsonResponse({ clientId: data.id }, 201);
      if (error.code !== '23505') throw new Error('Contact unavailable');
      const { data: existing, error: lookupError } = await db.from('hospitality_inquiries').select('id').eq('request_id', id).eq('source', 'chat').maybeSingle();
      if (lookupError || !existing) throw new Error('Contact unavailable');
      return jsonResponse({ clientId: existing.id });
    }
    const input = validateChatReply(body);
    return jsonResponse(checkChatResult(await chatRpc('reply_wuus_chat', { p_conversation_id: input.conversationId, p_request_id: input.requestId, p_reply_to: input.replyTo, p_expected_version: input.expectedVersion, p_body: input.body })));
  } catch (error) { return chatFailure(error); }
}
