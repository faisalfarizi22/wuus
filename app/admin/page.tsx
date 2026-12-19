import type { Metadata } from 'next';
import { OwnerDashboard } from './owner-dashboard';

export const metadata: Metadata = { title: 'Dashboard Owner · WUUS', robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string | string[]; client?: string | string[]; followUp?: string }> }) {
  const { tab, client, followUp } = await searchParams;
  return <OwnerDashboard tab={tab} clientId={typeof client === 'string' && /^\d{1,19}$/.test(client) ? client : undefined} followUp={followUp === 'due'} />;
}
