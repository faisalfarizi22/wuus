import type { Metadata } from 'next';
import { OwnerDashboard } from './owner-dashboard';
import { campaignIdPattern } from '@/lib/email-campaign';

export const metadata: Metadata = { title: 'Dashboard Owner · WUUS', robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string | string[]; client?: string | string[]; followUp?: string; campaign?: string | string[] }> }) {
  const { tab, client, followUp, campaign } = await searchParams;
  return <OwnerDashboard tab={tab} clientId={typeof client === 'string' && /^\d{1,19}$/.test(client) ? client : undefined}
    campaignId={typeof campaign === 'string' && campaignIdPattern.test(campaign) ? campaign.toLowerCase() : undefined} followUp={followUp === 'due'} />;
}
