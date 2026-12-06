import { useEffect, useMemo, useState, useCallback } from 'react';
import { useChain } from './ChainContext';
import { LUMA_TOKENS, UNIONCOIN_HEX, UNION_HEX } from './config';
import type { SavedWallet } from './tx';

export interface Asset { sym: string; issuer?: string; codes: string[] }

const hex = (s: string) => Array.from(s).map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join('').padEnd(40, '0');
export const codesFor = (sym: string) => (sym.length === 3 ? [sym, hex(sym)] : [hex(sym), sym]);
const dedupe = (a: string[]) => Array.from(new Set(a));
export const pf = (v: unknown) => { const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN; return Number.isFinite(n) ? n : null; };
export const amtOf = (x: any): number | null => (typeof x === 'string' ? Number(x) / 1e6 : x && typeof x === 'object' ? pf(x.value) : null);
export const fmtN = (n: number | null, d = 6) => (n == null ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: d }));

/** UNION + native + other tokens for the active chain, with currency codes read from each issuer. */
export function useAssets() {
  const { network, cfg, isLuma, stats, request } = useChain();
  const [disc, setDisc] = useState<Record<string, string[]>>({});
  const base = useMemo(() => ({
    union: { sym: isLuma ? 'UNION' : 'UnionCoin', issuer: cfg.unionIssuer, base: isLuma ? [UNION_HEX, 'UNION'] : [UNIONCOIN_HEX, 'UnionCoin'] },
    others: isLuma ? LUMA_TOKENS.filter((t) => t.symbol !== 'UNION').map((t) => ({ sym: t.symbol, issuer: t.issuer, base: codesFor(t.symbol) })) : [],
  }), [isLuma, cfg]);

  useEffect(() => {
    if (stats.status !== 'online') return;
    let alive = true;
    (async () => {
      const out: Record<string, string[]> = {};
      for (const a of [base.union, ...base.others]) {
        try { const r = await request('gateway_balances', { account: a.issuer, ledger_index: 'validated' }); out[a.issuer!] = Object.keys(r?.obligations || {}); } catch { /* defaults */ }
      }
      if (alive) setDisc((d) => ({ ...d, ...out }));
    })();
    return () => { alive = false; };
  }, [network, stats.status, request, base]);

  const mk = (a: { sym: string; issuer: string; base: string[] }): Asset => ({ sym: a.sym, issuer: a.issuer, codes: dedupe([...(disc[a.issuer] || []), ...a.base]) });
  const union = useMemo(() => mk(base.union), [base, disc]); // eslint-disable-line
  const others = useMemo(() => base.others.map(mk), [base, disc]); // eslint-disable-line
  const native: Asset = useMemo(() => ({ sym: cfg.native, codes: [cfg.native] }), [cfg]);
  return { union, others, native, all: [native, union, ...others] as Asset[] };
}

/** Live balances (native + each token) for a wallet on the active chain. */
export function useBalances(wallet: SavedWallet | null, assets: Asset[]) {
  const { stats, request } = useChain();
  const [bals, setBals] = useState<Record<string, number | null>>({});
  const [loading, setLoading] = useState(false);
  const key = assets.map((a) => a.sym + a.codes.join()).join('|');
  const reload = useCallback(async () => {
    if (!wallet || stats.status !== 'online') { setBals({}); return; }
    setLoading(true);
    const out: Record<string, number | null> = {};
    for (const a of assets) {
      try {
        if (!a.issuer) { const i = await request('account_info', { account: wallet.address, ledger_index: 'validated' }); out[a.sym] = Number(i.account_data.Balance) / 1e6; }
        else { const r = await request('account_lines', { account: wallet.address, peer: a.issuer }); const l = (r?.lines || []).find((x: any) => a.codes.includes(x.currency)); out[a.sym] = l ? Number(l.balance) : 0; }
      } catch (e: any) { out[a.sym] = /actNotFound|not found/i.test(String(e?.message)) ? 0 : null; }
    }
    setBals(out); setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet, stats.status, request, key]);
  useEffect(() => { reload(); }, [reload]);
  return { bals, reload, loading };
}
