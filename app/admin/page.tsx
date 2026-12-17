import type { Metadata } from 'next';
import { OwnerDashboard } from './owner-dashboard';

export const metadata: Metadata = { title: 'Dashboard Owner · WUUS', robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const { tab } = await searchParams;
  return <OwnerDashboard initialSection={tab === 'inbox' ? 'inbox' : 'clients'} />;
}
