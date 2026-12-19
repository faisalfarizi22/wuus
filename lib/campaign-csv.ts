import { parse } from 'csv-parse/sync';
import { RequestError } from './inquiry';

export const maxCampaignCsvBytes = 256 * 1024;
export const maxCampaignCsvRecipients = 1000;
const campaignEmailPattern = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;

export type CampaignCsv = {
  recipients: string[];
  invalid: number;
  duplicates: number;
  unsubscribed: number;
};

function parseRows(csv: string, delimiter: string): string[][] | undefined {
  try {
    return parse(csv, { bom: true, delimiter, skip_empty_lines: true, relax_column_count: true, trim: true });
  } catch { return undefined; }
}

export function inspectCampaignCsv(raw: unknown): CampaignCsv {
  if (typeof raw !== 'string' || !raw.trim()) throw new RequestError('Pilih file CSV yang berisi kolom Email.');
  if (new TextEncoder().encode(raw).length > maxCampaignCsvBytes) throw new RequestError('Ukuran CSV maksimal 256 KB.', 413);
  let rows: string[][] | undefined;
  for (const delimiter of [',', ';', '\t']) {
    const candidate = parseRows(raw, delimiter);
    if (candidate?.[0]?.some(column => column.trim().toLowerCase() === 'email')) {
      rows = candidate;
      break;
    }
  }
  if (!rows) throw new RequestError('CSV tidak terbaca. Simpan sebagai CSV UTF-8 dengan satu kolom bernama Email.');
  const [header, ...data] = rows;
  const columns = header.map(value => value.trim().toLowerCase());
  const emailIndex = columns.indexOf('email');
  if (emailIndex !== columns.lastIndexOf('email')) throw new RequestError('Gunakan satu kolom Email.');
  const unsubscribedIndex = columns.indexOf('unsubscribed');
  if (unsubscribedIndex !== columns.lastIndexOf('unsubscribed')) throw new RequestError('Gunakan satu kolom unsubscribed.');
  const recipients = new Set<string>();
  const excluded = new Set<string>();
  let invalid = 0;
  let duplicates = 0;
  for (const row of data) {
    if (row.every(value => !value.trim())) continue;
    const email = row[emailIndex]?.trim().toLowerCase();
    if (row.length !== columns.length || !email || email.length > 254 || email.indexOf('@') > 64 || !campaignEmailPattern.test(email)) {
      invalid++;
      continue;
    }
    const subscription = row[unsubscribedIndex]?.trim().toLowerCase();
    if (subscription && !['false', 'no', '0', 'tidak'].includes(subscription)) {
      excluded.add(email);
      continue;
    }
    if (recipients.has(email)) duplicates++;
    else recipients.add(email);
  }
  for (const email of excluded) recipients.delete(email);
  if (recipients.size > maxCampaignCsvRecipients) throw new RequestError('Satu kampanye dapat memuat maksimal 1.000 alamat email unik.', 422);
  return { recipients: [...recipients].sort(), invalid, duplicates, unsubscribed: excluded.size };
}
