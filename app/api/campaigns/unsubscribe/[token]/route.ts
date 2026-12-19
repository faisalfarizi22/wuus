import { campaignIdPattern } from '@/lib/email-campaign';
import { serviceClient } from '@/lib/inquiry-server';

function page(message: string, status: number, confirm = false) {
  return new Response(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Langganan email WUUS</title><style>body{font:16px/1.6 Arial,sans-serif;color:#172c3d;background:#f7f5ef;margin:40px 24px}main{max-width:520px;margin:auto}button{font:inherit;background:#172c3d;color:white;padding:12px 16px;border:0;border-radius:8px;cursor:pointer}</style></head><body><main><h1>Langganan email WUUS</h1><p>${message}</p>${confirm ? '<form method="post"><button type="submit">Berhenti berlangganan</button></form>' : ''}</main></body></html>`, {
    status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow' },
  });
}

async function unsubscribe(token: string, apply: boolean) {
  if (!campaignIdPattern.test(token)) return page('Tautan ini tidak berlaku.', 404);
  try {
    const { data, error } = await serviceClient().rpc('wuus_campaign_unsubscribe', { p_token: token, p_apply: apply });
    if (error) throw error;
    if (!data) return page('Tautan ini tidak berlaku.', 404);
    return apply
      ? page('Anda sudah berhenti berlangganan email pemasaran WUUS.', 200)
      : page('Konfirmasi untuk berhenti menerima email pemasaran WUUS.', 200, true);
  } catch {
    return page('Permintaan belum bisa diproses. Silakan coba lagi.', 503);
  }
}

type Context = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: Context) {
  return unsubscribe((await params).token, false);
}

export async function POST(_request: Request, { params }: Context) {
  return unsubscribe((await params).token, true);
}
