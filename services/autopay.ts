import { signAndSubmit, waitValidated, loadWallets, activeAddress, toClassic } from '../chain/tx';
import { LUMA_NETWORK_IDS } from '../chain/config';

type Req = (cmd: string, p?: Record<string, unknown>) => Promise<any>;

export const activeWallet = (net: 'XRPL' | 'LUMA') => {
  const ws = loadWallets(net); const a = activeAddress(net);
  return ws.find((w) => w.address === a) || ws[0] || null;
};

/** Native-coin Payment from the saved in-browser wallet to the treasury. No app fee; only the ledger network fee. */
export async function sendNative(request: Req, net: 'XRPL' | 'LUMA', dest: string, amount: number, memo: { type: string; data: string } = { type: 'union-donation', data: 'monthly' }) {
  const w = activeWallet(net);
  if (!w) throw new Error(`No saved ${net} wallet. Add one on the Wallet page.`);
  const drops = String(Math.round(amount * 1_000_000));
  const nid = net === 'LUMA' ? LUMA_NETWORK_IDS.mainnet : null;
  const r = await signAndSubmit(request, w.seed, w.address, { TransactionType: 'Payment', Destination: toClassic(dest), Amount: drops, Memos: [{ Memo: { MemoType: Buffer_hex(memo.type), MemoData: Buffer_hex(memo.data) } }] }, nid);
  if (!r.hash || (r.result !== 'tesSUCCESS' && r.result !== 'terQUEUED')) throw new Error(r.message || r.result || 'submit failed');
  const v = await waitValidated(request, r.hash);
  if (v !== 'tesSUCCESS') throw new Error(v ? `Ledger result ${v}` : 'Not validated yet, try again');
  return { hash: r.hash, from: w.address };
}
function Buffer_hex(s: string) { return Array.from(new TextEncoder().encode(s)).map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase(); }
