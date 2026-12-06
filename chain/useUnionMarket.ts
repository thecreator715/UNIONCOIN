import { useEffect, useRef, useState } from 'react';
import { useChain } from './ChainContext';
import { UNIONCOIN_HEX, UNION_HEX } from './config';

export interface UnionMarket {
  status: 'idle' | 'loading' | 'ok' | 'partial' | 'error';
  circulating: number | null;
  poolUnion: number | null;
  poolNative: number | null;
  priceNative: number | null;
  tvlNative: number | null;
  feePct: number | null;
  updatedAt: number | null;
  error: string | null;
  priceSeries: { t: number; v: number }[];
}

const INITIAL: UnionMarket = {
  status: 'idle', circulating: null, poolUnion: null, poolNative: null, priceNative: null, tvlNative: null,
  feePct: null, updatedAt: null, error: null, priceSeries: [],
};
const SERIES: Record<string, { t: number; v: number }[]> = {};
const pf = (t: unknown) => { const n = typeof t === 'string' ? parseFloat(t) : typeof t === 'number' ? t : NaN; return Number.isFinite(n) ? n : null; };

/** Live UNION supply + AMM price straight from the active chain's node. Nothing is mocked: a dash means no data. */
export function useUnionMarket(intervalMs = 30000): UnionMarket {
  const { network, cfg, request, stats } = useChain();
  const [m, setM] = useState<UnionMarket>(INITIAL);
  const alive = useRef(true);
  const online = stats.status === 'online';

  useEffect(() => {
    alive.current = true;
    setM({ ...INITIAL, priceSeries: SERIES[network] || [] });
    if (!online) return () => { alive.current = false; };

    const matchCode = (k: string) => cfg.unionCodes.includes(k) || k.toUpperCase() === UNIONCOIN_HEX || k.toUpperCase() === UNION_HEX;
    const load = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setM((p) => ({ ...p, status: p.updatedAt ? p.status : 'loading' }));
      const out: Partial<UnionMarket> = {};
      let fails = 0; let err: string | null = null;
      try {
        const r = await request('gateway_balances', { account: cfg.unionIssuer, ledger_index: 'validated' });
        const ob = r?.obligations || {};
        const key = Object.keys(ob).find(matchCode) ?? Object.keys(ob)[0];
        out.circulating = key ? pf(ob[key]) : null;
      } catch (e: any) { fails++; err = e.message; }
      try {
        const code = cfg.unionCodes[1] || cfg.unionCodes[0];
        const q = (c: string) => request('amm_info', { asset: { currency: code, issuer: cfg.unionIssuer }, asset2: { currency: c }, ledger_index: 'validated' });
        const r = await q('XRP').catch(async (e) => { if (network === 'LUMA') return q('LUMA'); throw e; });
        const amm = r?.amm;
        if (amm) {
          const sides = [amm.amount, amm.amount2];
          const nat = sides.find((x: any) => typeof x === 'string');
          const tok = sides.find((x: any) => x && typeof x === 'object');
          const poolNative = nat != null ? Number(nat) / 1e6 : null;
          const poolUnion = tok ? pf(tok.value) : null;
          out.poolNative = poolNative; out.poolUnion = poolUnion;
          if (poolNative && poolUnion) { out.priceNative = poolNative / poolUnion; out.tvlNative = poolNative * 2; }
          out.feePct = amm.trading_fee != null ? Number(amm.trading_fee) / 1000 : null;
        }
      } catch (e: any) { fails++; err = e.message; }
      if (!alive.current) return;
      const now = Date.now();
      setM((p) => {
        let series = p.priceSeries;
        if (out.priceNative != null) { series = [...series, { t: now, v: out.priceNative }].slice(-120); SERIES[network] = series; }
        return { ...p, ...out, priceSeries: series, updatedAt: now, status: fails === 2 ? 'error' : fails === 1 ? 'partial' : 'ok', error: fails ? err : null };
      });
    };
    load();
    const id = setInterval(load, intervalMs);
    return () => { alive.current = false; clearInterval(id); };
  }, [network, cfg, request, online, intervalMs]);

  return m;
}
