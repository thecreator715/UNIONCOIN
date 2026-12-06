import * as keypairs from 'ripple-keypairs';
import { encodeForSigning, encode } from 'ripple-binary-codec';
import { codec, encodeAccountID } from 'ripple-address-codec';

export interface SavedWallet { seed: string; address: string; algo: string; label: string }

export const loadWallets = (network: string): SavedWallet[] => { try { return JSON.parse(localStorage.getItem(`union_wallets_${network}_v1`) || '[]'); } catch { return []; } };
export const activeAddress = (network: string) => { try { return localStorage.getItem(`union_wallet_active_${network}`); } catch { return null; } };

/** LUMA "L…" addresses share the account-ID bytes of an XRPL "r…" address; binary encoding uses the r form. */
export const toClassic = (addr: string): string => {
  if (!addr || addr[0] === 'r') return addr;
  const b = codec.decodeChecked(addr);
  return encodeAccountID(b.slice(1));
};

export const sigFig = (n: number, digits = 15) => {
  const s = Number(n.toPrecision(digits));
  return s.toString().includes('e') ? s.toFixed(12).replace(/\.?0+$/, '') : s.toString();
};

type Req = (cmd: string, p?: Record<string, unknown>) => Promise<any>;

/** Fill, sign locally and submit. Returns the submit result plus tx hash. Seeds never leave the browser. */
export async function signAndSubmit(request: Req, seed: string, address: string, tx: Record<string, any>, networkId: number | null) {
  const kp = keypairs.deriveKeypair(seed);
  const info = await request('account_info', { account: address, ledger_index: 'current' });
  const feeInfo = await request('fee').catch(() => null);
  const led = await request('ledger_current').catch(() => null);
  const baseFee = Number(feeInfo?.drops?.open_ledger_fee ?? feeInfo?.drops?.base_fee ?? 10);
  const full: Record<string, any> = {
    ...tx,
    Account: toClassic(address),
    Sequence: info.account_data.Sequence,
    Fee: tx.Fee ?? String(Math.max(12, Math.ceil(baseFee * 1.3))),
    SigningPubKey: kp.publicKey,
  };
  if (led?.ledger_current_index) full.LastLedgerSequence = led.ledger_current_index + 20;
  if (networkId && networkId > 1024) full.NetworkID = networkId;
  const sig = keypairs.sign(encodeForSigning(full as any), kp.privateKey);
  const blob = encode({ ...full, TxnSignature: sig } as any);
  const res = await request('submit', { tx_blob: blob });
  return { result: res?.engine_result as string, message: res?.engine_result_message as string, hash: res?.tx_json?.hash as string };
}

export async function waitValidated(request: Req, hash: string, tries = 15) {
  for (let i = 0; i < tries; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    try {
      const r = await request('tx', { transaction: hash });
      if (r?.validated) return r?.meta?.TransactionResult as string;
    } catch { /* not found yet */ }
  }
  return null;
}
