import { RequestError } from './inquiry';
import { record, str } from './client-workspace';

export const starterCampaign = {
  name: 'WUUS — Contoh website untuk usaha',
  subject: 'Lihat contoh website untuk usaha Anda',
  preview: 'Coba katalog, pemesanan, dan fitur untuk berbagai jenis usaha.',
  title: 'Lihat contoh website untuk usaha Anda',
  body: 'Coba katalog menu di Dapur Saji, daftar layanan bengkel di Putaran Motor, atau estimasi biaya dan pelacakan pesanan di Bersih Laundry.\n\nKalau ada contoh yang cocok dengan usaha Anda, balas email ini dan ceritakan bagian yang ingin Anda sesuaikan.',
  button: 'Lihat contoh desain',
  destination: 'https://webuntukusaha.com/contoh',
  showExample: true,
};

const lengths = { name: 120, subject: 180, preview: 180, title: 180, body: 3600, button: 65, destination: 450 } as const;
export const campaignLengths = lengths;
export type CampaignContent = Record<keyof typeof lengths, string> & { showExample: boolean };
export type CampaignState = 'draft' | 'creating' | 'prepared' | 'sending' | 'submitted' | 'uncertain';
export type Campaign = {
  id: string;
  content: CampaignContent;
  status: CampaignState;
  version: number;
  provider_id: string | null;
  provider_status: string | null;
  recipient_count: number | null;
  csv_count: number | null;
  provider_import_id: string | null;
  updated_at: string;
};
export type CampaignAudience = {
  count: number;
  recipients: string[];
  fingerprint: string;
  excluded: number;
};
export const campaignReportLabels = {
  sent: 'Dikirim', delivered: 'Diterima server tujuan', opened: 'Dibuka', clicked: 'Diklik',
  bounced: 'Gagal diterima', unsubscribed: 'Berhenti berlangganan',
} as const;
export type CampaignReportEvent = keyof typeof campaignReportLabels;
export type CampaignReportPage = { count: number; hasMore: boolean; next: string | null };

export function validateCampaignContent(raw: unknown): CampaignContent {
  const input = record(raw);
  const content = Object.fromEntries(Object.entries(lengths).map(([field, max]) => {
    const value = str(input[field], max, field);
    if (field !== 'preview' && !value) throw new RequestError('Lengkapi nama kampanye, subjek, judul, isi, serta tombol dan tautannya.');
    if (['name', 'subject', 'preview', 'title', 'button'].includes(field) && /[\r\n]/.test(value)) throw new RequestError('Judul dan label hanya boleh satu baris.');
    if (['subject', 'preview'].includes(field) && /[{}]/.test(value)) throw new RequestError('Subjek dan teks pratinjau harus berupa teks biasa.');
    return [field, value];
  })) as Record<keyof typeof lengths, string>;
  try {
    const url = new URL(content.destination);
    if (url.origin !== 'https://webuntukusaha.com' || url.username || url.password) throw new Error();
    content.destination = url.href;
  } catch { throw new RequestError('Gunakan tautan HTTPS ke webuntukusaha.com.'); }
  if (typeof input.showExample !== 'boolean') throw new RequestError('Periksa pilihan gambar.');
  return { ...content, showExample: input.showExample };
}

export const campaignIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function campaignId(value: unknown) {
  if (typeof value !== 'string' || !campaignIdPattern.test(value)) throw new RequestError('ID kampanye tidak valid.');
  return value.toLowerCase();
}

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '{': '&#123;', '}': '&#125;' };
const escape = (value: string) => value.replace(/[&<>"'{}]/g, char => entities[char]);

export function renderCampaign(content: CampaignContent, address: string, mode: 'send' | 'preview' | 'test' = 'send') {
  const paragraphs = content.body.split(/\n\s*\n/).map(p =>
    `<p style="margin:0 0 14px;font-size:16px;line-height:26px">${escape(p).replace(/\r?\n/g, '<br>')}</p>`).join('');
  const unsubscribe = mode === 'send' ? '{{{RESEND_UNSUBSCRIBE_URL}}}' : '#footer';
  const destination = mode === 'preview' ? '#footer' : escape(content.destination);
  const example = content.showExample ? `<tr><td style="padding:24px 22px 0">
    <img src="https://webuntukusaha.com/images/concepts/dapur-saji/preview-v2.webp" alt="Pratinjau contoh desain Dapur Saji" width="554" style="display:block;width:100%;max-width:554px;height:auto;border:0;border-radius:8px">
    <p style="margin:6px 0 0;color:#645848;font-size:13px;line-height:20px">Contoh desain · Dapur Saji</p>
  </td></tr>` : '';
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(content.subject)}</title></head>
  <body style="margin:0;padding:0;background:#f5efe6;color:#1c2e43;font-family:Arial,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="table-layout:fixed;background:#f5efe6"><tr><td style="padding:16px 8px" align="center">
    <!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="table-layout:fixed;max-width:600px;background:#fffcf6;border:1px solid #dfd4c3;border-radius:14px;overflow:hidden">
      <tr><td style="padding:18px 22px;font-size:15px"><strong>WUUS</strong> · Web Untuk Usaha</td></tr>
      <tr><td bgcolor="#1C2E43" style="padding:27px 22px 30px;color:#fffaf2">
        <h1 style="margin:0 0 12px;font-size:32px;line-height:38px;overflow-wrap:anywhere">${escape(content.title)}</h1>
        ${content.preview ? `<p style="margin:0 0 18px;color:#eee8e0;line-height:24px">${escape(content.preview)}</p>` : ''}
        <a href="${destination}" style="display:inline-block;padding:12px 16px;border-radius:7px;background:#f6cf83;color:#1c2e43;font-size:15px;line-height:20px;font-weight:bold;text-decoration:none">${escape(content.button)} &rarr;</a>
      </td></tr>
      ${example}
      <tr><td style="padding:23px 22px;color:#34485d;overflow-wrap:anywhere">${paragraphs}<strong style="font-size:15px">Tim WUUS</strong></td></tr>
      <tr><td id="footer" bgcolor="#F5EFE6" style="padding:17px 22px;border-top:1px solid #dfd4c3;color:#645848;font-size:13px;line-height:21px">
        <strong>WUUS · Web Untuk Usaha</strong><br>${escape(address || 'Alamat usaha akan tampil di sini.')}<br>
        Anda menerima email ini karena berlangganan kabar dari WUUS.<br>
        ${mode === 'test' ? 'Contoh tautan berhenti langganan · email uji' : `<a href="${unsubscribe}" style="color:#1c2e43;text-decoration:underline">Berhenti langganan</a>`}
      </td></tr>
    </table><!--[if mso]></td></tr></table><![endif]-->
    </td></tr></table>
  </body></html>`;
}
