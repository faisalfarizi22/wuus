import { dashboardDate } from './client-workspace';
import { RequestError } from './inquiry';

export function adminListParams(params: URLSearchParams) {
  const page = params.get('page') ?? '0';
  if (!/^\d{1,5}$/.test(page)) throw new RequestError('Halaman tidak valid.');
  const term = params.get('q')?.trim() ?? '';
  if (term.length > 160 || /[\u0000-\u001f]/.test(term)) throw new RequestError('Kata pencarian tidak valid.');
  const from = dashboardDate(params.get('from') ?? '');
  const to = dashboardDate(params.get('to') ?? '');
  if (from && to && from > to) throw new RequestError('Tanggal mulai harus sebelum atau sama dengan tanggal akhir.');
  const oldestFirst = params.get('sort') === 'oldest';
  return { page: Number(page), term, from, to, oldestFirst };
}

export function contactSearchPattern(term: string) {
  return '%' + escapeLike(term) + '%';
}

export function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, '\\$&');
}
