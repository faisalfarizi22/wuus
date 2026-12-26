import { RequestError } from './inquiry';
import { record, str } from './client-workspace';
import { rupiah, umkmOffers } from './umkm-offers';

const websitePlus = umkmOffers[0];
const offerPrice = rupiah(websitePlus.price);
const offerDetails = `DP 50%. Pemeliharaan bulan pertama sudah termasuk.\nMulai bulan kedua ${rupiah(websitePlus.monthlyPrice)}/bulan. Domain dihitung terpisah.`;

export const introductionCampaign: CampaignContent = {
  name: 'WUUS — Perkenalan',
  subject: 'Permudah pelanggan menemukan usaha Anda',
  preview: `Pembuatan website mulai ${offerPrice}, termasuk pemeliharaan bulan pertama.`,
  title: 'Bantu pelanggan menemukan usaha Anda.',
  lead: 'Hadirkan profil, produk atau layanan, dan kontak usaha Anda dalam satu website.',
  body: 'Halo, Bapak/Ibu.\n\nSebelum menghubungi sebuah usaha, pelanggan sering ingin tahu dulu layanan yang tersedia, lokasi, atau cara memesan. Website membantu mereka menemukan informasi itu dengan mudah.\n\nWUUS membantu membuat dan mengelola website sesuai kebutuhan usaha Anda.',
  button: 'Diskusikan kebutuhan website',
  destination: 'https://webuntukusaha.com/inquiries?jenis=solution',
  showExample: true,
  showcaseLink: true,
  layout: 'introduction-v1',
  offer: { price: offerPrice, details: offerDetails },
};

export const starterCampaign: CampaignContent = {
  name: 'WUUS — Contoh website untuk usaha',
  subject: 'Lihat contoh website untuk usaha Anda',
  preview: 'Coba katalog, pemesanan, dan fitur untuk berbagai jenis usaha.',
  title: 'Lihat contoh website untuk usaha Anda',
  lead: 'Jelajahi website profil, katalog, dan pemesanan yang bisa disesuaikan dengan usaha Anda.',
  body: 'Coba katalog menu di Dapur Saji, daftar layanan bengkel di Putaran Motor, atau estimasi biaya dan pelacakan pesanan di Bersih Laundry.\n\nKalau ada contoh yang cocok dengan usaha Anda, balas email ini dan ceritakan bagian yang ingin Anda sesuaikan.',
  button: 'Lihat contoh desain',
  destination: 'https://webuntukusaha.com/contoh',
  showExample: true,
  layout: 'showcase-v1',
};

export const propertyCampaign: CampaignContent = {
  name: 'WUUS Properti 3D — Pengembang dan agen properti',
  subject: 'Ajak calon pembeli menjelajahi rumah sebelum dibangun',
  preview: 'Bagikan tur rumah 3D lewat WhatsApp. Calon pembeli bisa langsung membukanya di ponsel.',
  title: 'Ajak pembeli masuk sebelum rumah dibangun.',
  lead: 'Dengan satu tautan, calon pembeli bisa menjelajahi setiap ruang dari ponsel tanpa memasang aplikasi.',
  body: 'Halo, Bapak/Ibu.\n\nSaat calon pembeli bertanya apakah ruang makan menyatu dengan dapur, Anda bisa mengajak mereka melihat sendiri tata ruangnya.\n\nWUUS mengubah denah rumah menjadi tur 3D interaktif. Anda bisa mengirim tautan tur lewat WhatsApp atau menampilkannya di website proyek.\n\nUntuk mendapatkan perkiraan biaya, cukup beri tahu kami luas bangunan dan jumlah lantai rumah yang Anda pasarkan.',
  button: 'Konsultasikan proyek Anda',
  destination: 'https://webuntukusaha.com/inquiries?jenis=general&layanan=tur',
  showExample: true,
  showcaseLink: true,
  layout: 'property-v1',
};

export const campaignPresets = [
  { label: 'Perkenalan WUUS', content: introductionCampaign },
  { label: 'Contoh desain', content: starterCampaign },
  { label: 'Properti 3D', content: propertyCampaign },
] as const;

const lengths = { name: 120, subject: 180, preview: 180, title: 180, body: 3600, button: 65, destination: 450 } as const;
export const campaignLengths = lengths;
export const campaignDesignLengths = { lead: 260, price: 50, details: 320 } as const;
type CampaignLayout = 'introduction-v1' | 'showcase-v1' | 'property-v1';
export type CampaignContent = Record<keyof typeof lengths, string> & {
  showExample: boolean;
  showcaseLink?: boolean;
  layout?: CampaignLayout;
  lead?: string;
  offer?: { price: string; details: string };
};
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
export type CampaignDeliverySummary = Record<'queued' | 'processing' | 'accepted' | 'failed' | 'blocked' | 'uncertain', number>;
export const campaignDeliveryLabels: Record<keyof CampaignDeliverySummary, string> = {
  queued: 'Dalam antrean', processing: 'Sedang diproses', accepted: 'Diterima Resend',
  failed: 'Ditolak Resend', blocked: 'Dikecualikan', uncertain: 'Perlu diperiksa',
};
export type CampaignDeliveryReceipt = { email: string; status: keyof CampaignDeliverySummary };
export type CampaignFunnel = { accepted: number | null; responses: number; closed: number; depositPaid: number };
export type CampaignOption = { id: string; name: string };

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
  const base = { ...content, showExample: input.showExample };
  const layout = input.layout;
  if (layout === undefined) return base;
  if (layout !== 'introduction-v1' && layout !== 'showcase-v1' && layout !== 'property-v1') throw new RequestError('Pilih desain email yang tersedia.');
  const lead = str(input.lead ?? '', campaignDesignLengths.lead, 'pengantar');
  const design = { ...base, layout, lead, ...(layout !== 'showcase-v1' && input.showcaseLink === true ? { showcaseLink: true } : {}) } as const;
  if (input.offer === undefined) return design;
  const offer = record(input.offer);
  const price = str(offer.price, campaignDesignLengths.price, 'biaya pembuatan');
  const details = str(offer.details, campaignDesignLengths.details, 'rincian biaya');
  if (!price || !details || /[\r\n]/.test(price)) throw new RequestError('Lengkapi harga dalam satu baris dan rincian biaya.');
  return { ...design, offer: { price, details } };
}

export const campaignIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function campaignId(value: unknown) {
  if (typeof value !== 'string' || !campaignIdPattern.test(value)) throw new RequestError('ID kampanye tidak valid.');
  return value.toLowerCase();
}

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '{': '&#123;', '}': '&#125;' };
const escape = (value: string) => value.replace(/[&<>"'{}]/g, char => entities[char]);

type CampaignMode = 'send' | 'preview' | 'test';
export type CampaignCopy = 'current' | 'previous';
const previousBrand = 'Web Untuk Usaha';
const signOff = 'Hormat kami,';
const senderName = 'Tim WUUS';
export const unsubscribePlaceholder = '{{{RESEND_UNSUBSCRIBE_URL}}}';
const subscriberNote = 'Anda menerima email ini karena telah berlangganan informasi dari WUUS.';
const highlights = [
  ['Tampilkan profil usaha', 'Perkenalkan usaha dan layanan Anda melalui website dengan domain sendiri.'],
  ['Permudah pelanggan', 'Sediakan katalog, informasi kontak, dan cara memesan di satu tempat.'],
  ['Dukungan teknis', 'Kami membantu memperbarui konten dan menangani kendala teknis sesuai paket.'],
] as const;
const visuals = {
  'introduction-v1': { slug: 'ruang-kayu', name: 'Ruang Kayu' },
  'showcase-v1': { slug: 'dapur-saji', name: 'Dapur Saji' },
  'property-v1': { slug: 'properti-3d', name: 'Tipe 72/120' },
} as const;
const site = 'https://webuntukusaha.com';
function exampleLink(content: CampaignContent) {
  return content.layout === 'property-v1'
    ? { url: site + '/tur/rumah/72-120', label: 'Jelajahi contoh tur 3D' }
    : { url: site + '/contoh', label: 'Lihat contoh desain' };
}

export function renderCampaign(content: CampaignContent, address: string, mode: CampaignMode = 'send', copy: CampaignCopy = 'current') {
  return content.layout ? renderEditorialCampaign(content, address, mode, copy) : renderLegacyCampaign(content, address, mode, copy);
}

export function renderCampaignText(content: CampaignContent, address: string, mode: 'send' | 'test' = 'send', copy: CampaignCopy = 'current') {
  const example = exampleLink(content);
  const benefits = content.layout === 'introduction-v1' ? highlights.map(([label, description]) => `${label} — ${description}`) : [];
  const price = content.offer ? [`Biaya pembuatan mulai ${content.offer.price}`, content.offer.details] : [];
  return [
    content.title, content.lead, content.body, ...benefits, ...price,
    `${content.button}: ${content.destination}`, ...(content.showcaseLink ? [example.label + ': ' + example.url] : []), copy === 'previous' ? `Salam,\nWUUS — ${previousBrand}` : `${signOff}\n${senderName}`,
    address, site, subscriberNote,
  ].flatMap(line => line ? [line.replace(/[{}]/g, '')] : []).concat(mode === 'send'
    ? `Berhenti berlangganan: ${unsubscribePlaceholder}`
    : 'Tautan berhenti berlangganan tersedia pada email kampanye.').join('\n\n');
}

function renderEditorialCampaign(content: CampaignContent, address: string, mode: CampaignMode, copy: CampaignCopy) {
  const introduction = content.layout === 'introduction-v1';
  const property = content.layout === 'property-v1';
  const visual = visuals[content.layout ?? 'showcase-v1'];
  const example = exampleLink(content);
  const sampleHref = mode === 'preview' ? '#footer' : example.url;
  const destination = mode === 'preview' ? '#footer' : escape(content.destination);
  const imagePath = `/images/email/${visual.slug}.jpg`;
  const imageSrc = mode === 'preview' ? imagePath : site + imagePath;
  const caption = `Contoh desain · ${visual.name}`;
  const paragraphs = escape(content.body).split(/\n\s*\n/).map((paragraph, index) =>
    `<p style="margin:0 0 13px;font-size:16px;line-height:25px">${index === 0 && paragraph.length < 70 ? `<strong>${paragraph}</strong>` : paragraph.replace(/\r?\n/g, '<br>')}</p>`).join('');
  const benefitRows = introduction ? `<tr><td class="inset" style="padding:0 32px 24px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #dfd9ce">
      ${highlights.map(([label, description], index) => `<tr>
        <td valign="top" width="21" style="padding:${index === 0 ? 20 : 12}px 0 0"><span aria-hidden="true" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#997035"></span></td>
        <td style="padding:${index === 0 ? 14 : 6}px 0 5px">
          <strong style="font-size:15px;line-height:22px">${label}</strong>
          <p style="margin:1px 0 0;color:#465864;font-size:14px;line-height:21px">${description}</p>
        </td></tr>`).join('')}
    </table>
  </td></tr>` : '';
  const cta = `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0"><tr><td bgcolor="#172C3D" align="center" style="border-radius:8px;mso-padding-alt:14px 16px">
    <a href="${destination}" style="display:block;padding:14px 16px;color:#ffffff;font-size:16px;line-height:22px;font-weight:bold;text-decoration:none">${escape(content.button)} &rarr;</a>
  </td></tr></table>`;

  return `<!doctype html><html lang="id"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escape(content.subject)}</title>
    <style>@media only screen and (max-width:480px){.inset{padding-left:20px!important;padding-right:20px!important}.title{font-size:28px!important;line-height:34px!important}}</style>
  </head><body style="margin:0;padding:0;background:#f1ede5;font-family:Arial,Helvetica,sans-serif;color:#172c3d;-webkit-text-size-adjust:100%">
    ${(property || mode !== 'send') && content.preview ? `<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all">${escape(content.preview)}</div>` : ''}
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" bgcolor="#F1EDE5" style="table-layout:fixed"><tr><td style="padding:12px 8px" align="center">
      <!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
      <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" bgcolor="#FFFFFF" style="max-width:600px;table-layout:fixed;border-radius:12px;overflow:hidden;color:#172c3d">
        <tr><td class="inset" style="padding:17px 32px">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
            <td style="font-size:22px;font-weight:bold;letter-spacing:-0.6px">WUUS<span style="color:#997035">.</span></td>
            ${copy === 'previous' ? `<td align="right" style="color:#465864;font-size:12px;line-height:18px">${previousBrand}</td>` : ''}
          </tr></table>
        </td></tr>
        <tr><td class="inset" bgcolor="#172C3D" style="padding:31px 32px ${content.showExample ? 22 : 31}px;color:#ffffff">
          <p style="margin:0 0 10px;color:#f4cf85;font-size:12px;line-height:18px;font-weight:bold;letter-spacing:1.1px">${property ? 'WUUS PROPERTI 3D' : introduction ? 'Website untuk usaha' : 'Contoh desain WUUS'}</p>
          <h1 class="title" style="margin:0;${property ? 'font-family:Georgia,Times New Roman,serif;font-weight:400;font-size:38px;line-height:42px;' : 'font-size:32px;line-height:38px;'}letter-spacing:-0.6px;overflow-wrap:anywhere">${escape(content.title)}</h1>
          ${content.lead ? `<p style="margin:11px 0 0;color:#f7f5ef;font-size:16px;line-height:25px;overflow-wrap:anywhere">${escape(content.lead)}</p>` : ''}
          ${!property && content.showExample ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:21px">
            <tr><td bgcolor="#F7F5EF" style="padding:8px 11px;color:#465864;font-size:11px;line-height:16px;border-radius:8px 8px 0 0"><span aria-hidden="true" style="color:#997035">&bull; &bull; &bull;</span>&nbsp; webuntukusaha.com</td></tr>
            <tr><td bgcolor="#EDE4D3"><img src="${imageSrc}" width="536" alt="Tampilan website ${visual.name}, contoh desain WUUS" style="display:block;width:100%;max-width:536px;height:auto;border:0;color:#172c3d;font-size:14px"></td></tr>
            <tr><td style="padding-top:8px;color:#f7f5ef;font-size:12px;line-height:18px">${caption}</td></tr>
          </table>` : ''}
        </td></tr>${property && content.showExample ? `
        <tr><td bgcolor="#F7F5EF">
          ${content.showcaseLink ? `<a href="${sampleHref}" style="text-decoration:none">` : ''}<img src="${imageSrc}" width="600" alt="Fasad rumah dua lantai tipe 72/120, contoh desain WUUS" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:#172c3d;font-size:14px">${content.showcaseLink ? '</a>' : ''}
        </td></tr>
        <tr><td class="inset" bgcolor="#F7F5EF" style="padding:12px 32px;color:#465864;font-size:13px;line-height:20px">${caption} · 2 lantai</td></tr>` : ''}
        <tr><td class="inset" style="padding:26px 32px 6px;overflow-wrap:anywhere">${paragraphs}</td></tr>
        ${benefitRows}
        <tr><td class="inset" style="padding:0 32px 25px">
          ${content.offer ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#F7F5EF" style="padding:20px 16px 16px;border:1px solid #e4dbca;border-radius:10px">
            <p align="center" style="margin:0;color:#465864;font-size:13px;line-height:20px">Biaya pembuatan mulai</p>
            <p align="center" style="margin:3px 0 6px;font-size:28px;line-height:34px;font-weight:bold;overflow-wrap:anywhere">${escape(content.offer.price)}</p>
            <p align="center" style="margin:0 0 15px;color:#465864;font-size:13px;line-height:21px;overflow-wrap:anywhere">${escape(content.offer.details).replace(/\r?\n/g, '<br>')}</p>
            ${cta}
          </td></tr></table>` : cta}${content.showcaseLink ? `
          <p align="center" style="margin:13px 0 0;font-size:14px;line-height:21px"><a href="${sampleHref}" style="color:#172c3d;text-decoration:underline">${example.label}</a></p>` : ''}
        </td></tr>
        <tr><td class="inset" style="padding:0 32px 24px;font-size:15px;line-height:22px">${copy === 'previous' ? `Salam,<br><strong>WUUS — ${previousBrand}</strong>` : `${signOff}<br><strong>${senderName}</strong>`}</td></tr>
        <tr><td id="footer" class="inset" bgcolor="#F7F5EF" align="center" style="padding:18px 32px;border-top:1px solid #dfd9ce;color:#465864;font-size:12px;line-height:19px;overflow-wrap:anywhere">
          <strong style="color:#172c3d">WUUS · Website &amp; Sistem Bisnis</strong><br>
          ${escape(address || 'Alamat usaha akan tampil di sini.')}<br>
          <a href="${mode === 'preview' ? '#footer' : site}" style="color:#172c3d;text-decoration:underline">webuntukusaha.com</a>
          <p style="margin:12px 0 0">${subscriberNote}<br>
            ${mode === 'test' ? 'Tautan berhenti berlangganan tersedia pada email kampanye.' : `<a href="${mode === 'send' ? unsubscribePlaceholder : '#footer'}" style="color:#172c3d;text-decoration:underline">Berhenti berlangganan</a>`}</p>
        </td></tr>
      </table><!--[if mso]></td></tr></table><![endif]-->
    </td></tr></table>
  </body></html>`;
}

function renderLegacyCampaign(content: CampaignContent, address: string, mode: CampaignMode, copy: CampaignCopy) {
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
      <tr><td style="padding:18px 22px;font-size:15px"><strong>WUUS</strong>${copy === 'previous' ? ` · ${previousBrand}` : ''}</td></tr>
      <tr><td bgcolor="#1C2E43" style="padding:27px 22px 30px;color:#fffaf2">
        <h1 style="margin:0 0 12px;font-size:32px;line-height:38px;overflow-wrap:anywhere">${escape(content.title)}</h1>
        ${content.preview ? `<p style="margin:0 0 18px;color:#eee8e0;line-height:24px">${escape(content.preview)}</p>` : ''}
        <a href="${destination}" style="display:inline-block;padding:12px 16px;border-radius:7px;background:#f6cf83;color:#1c2e43;font-size:15px;line-height:20px;font-weight:bold;text-decoration:none">${escape(content.button)} &rarr;</a>
      </td></tr>
      ${example}
      <tr><td style="padding:23px 22px;color:#34485d;overflow-wrap:anywhere">${paragraphs}${copy === 'current' ? `${signOff}<br>` : ''}<strong style="font-size:15px">${senderName}</strong></td></tr>
      <tr><td id="footer" bgcolor="#F5EFE6" style="padding:17px 22px;border-top:1px solid #dfd4c3;color:#645848;font-size:13px;line-height:21px">
        <strong>WUUS${copy === 'previous' ? ` · ${previousBrand}` : ''}</strong><br>${escape(address || 'Alamat usaha akan tampil di sini.')}<br>
        Anda menerima email ini karena berlangganan kabar dari WUUS.<br>
        ${mode === 'test' ? 'Contoh tautan berhenti langganan · email uji' : `<a href="${unsubscribe}" style="color:#1c2e43;text-decoration:underline">Berhenti langganan</a>`}
      </td></tr>
    </table><!--[if mso]></td></tr></table><![endif]-->
    </td></tr></table>
  </body></html>`;
}
