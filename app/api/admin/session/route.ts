import { jsonResponse, RequestError } from '@/lib/inquiry';
import { requireOwner } from '@/lib/inquiry-server';

export async function GET(request: Request) {
  try {
    await requireOwner(request);
    return jsonResponse({ verified: true });
  } catch (error) {
    if (error instanceof RequestError) return jsonResponse({ error: error.message }, error.status);
    return jsonResponse({ error: 'Akses Owner belum dapat diperiksa.' }, 503);
  }
}
