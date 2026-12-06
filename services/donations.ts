// Donation ledger client — talks to the union-rewards Cloudflare Worker (KV-backed).
export const DONATION_API = 'https://union-rewards.aixalpha.workers.dev';

export interface DonationRecord {
  id: string; t: number; net: 'XRPL' | 'LUMA'; donor: string; method: 'XRP' | 'PayPal';
  recurring: boolean; planId?: string; amount: number; verified: boolean;
  status: 'confirmed' | 'pledged' | 'pending'; hash?: string; from?: string;
}

const KEY = 'union_donor_id_v1';
export function donorId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id || !/^[A-Za-z0-9_-]{6,64}$/.test(id)) {
      const a = new Uint8Array(12); crypto.getRandomValues(a);
      id = 'd_' + Array.from(a, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 20);
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch { return 'd_session_' + Math.random().toString(36).slice(2, 10); }
}
export function setDonorId(id: string): boolean {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(id)) return false;
  try { localStorage.setItem(KEY, id); return true; } catch { return false; }
}

async function call(path: string, init?: RequestInit) {
  const r = await fetch(DONATION_API + path, init);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}

export const recordDonation = (b: { network: string; method: 'XRP' | 'PayPal'; amount: number; recurring: boolean; planId?: string; hash?: string }): Promise<{ record: DonationRecord }> =>
  call('/donation', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...b, donor: donorId() }) });

export const fetchDonations = (): Promise<{ records: DonationRecord[]; totals: Record<string, { n: number; amount: number }> }> =>
  call('/donations?donor=' + encodeURIComponent(donorId()));
