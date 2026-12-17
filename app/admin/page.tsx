import type { Metadata } from 'next';
import { ClientDashboard } from './client-dashboard';

export const metadata: Metadata = { title: 'Klien · WUUS', robots: { index: false, follow: false } };

export default function AdminPage() {
  return <ClientDashboard />;
}
