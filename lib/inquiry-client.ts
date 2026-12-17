import type { IntakeDetails } from './inquiry';

type Submission = {
  requestId: string; hotelName: string; contactName: string; email: string;
  consent: boolean; companyWebsite: string;
} & ({
  websiteUrl: string; notes: string; requestType: 'review' | 'proposal';
  source: 'hospitality' | 'review' | 'umkm'; intake?: undefined;
} | {
  source: 'umkm'; intake: IntakeDetails;
});

export function requestIdentity(payload: unknown, previous: { fingerprint: string; id: string } | null) {
  const fingerprint = JSON.stringify(payload);
  return previous?.fingerprint === fingerprint ? previous : { fingerprint, id: crypto.randomUUID() };
}

export async function submitInquiry(input: Submission): Promise<string> {
  const unavailable = input.intake
    ? 'Permintaan belum tersimpan. Silakan coba lagi.'
    : 'Your request could not be saved. Please try again.';
  try {
    const response = await fetch('/api/inquiries', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input), signal: AbortSignal.timeout(20_000),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.received !== true) throw new Error(result?.error || unavailable);
    if (input.intake && result.requestId !== input.requestId) {
      throw new Error('Pengiriman belum bisa dikonfirmasi. Coba lagi dengan formulir yang sama.');
    }
    return input.requestId;
  } catch (error) {
    if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError' || error instanceof TypeError)) {
      throw new Error(input.intake
        ? 'Pengiriman belum bisa dikonfirmasi. Coba lagi dengan formulir yang sama.'
        : 'We could not confirm receipt. Please retry using the same form, or email WUUS directly.');
    }
    throw error;
  }
}
