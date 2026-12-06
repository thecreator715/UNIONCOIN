import React, { useEffect, useMemo, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity, Layers, Globe, ExternalLink, Infinity as InfinityIcon } from 'lucide-react';
import { Theme } from '../types';
import { useChain } from '../chain/ChainContext';
import { useUnionMarket } from '../chain/useUnionMarket';
import { LUMA_TOKENS } from '../chain/config';
import { PageHeader, StatCard, fmtBig, fmtPrice } from '../components/ui';

interface Row { id: string; symbol: string; name: string; issuer: string | null; native?: boolean; blurb: string }

const Tokens: React.FC<{ theme: Theme }> = () => {
  const { network, cfg, request, stats } = useChain();
  const isLuma = network === 'LUMA';
  const online = stats.status === 'online';
  const market = useUnionMarket();

  const rows: Row[] = useMemo(() => {
    const native: Row = { id: 'native', symbol: isLuma ? 'LUMA' : 'XRP', name: isLuma ? 'LUMA' : 'XRP', issuer: null, native: true,
      blurb: isLuma ? 'Native asset of the LUMA Network. Pays fees and reserves.' : 'Native asset of the XRP Ledger. Pays fees and reserves.' };
    if (isLuma) {
      return [native, ...LUMA_TOKENS.map((t) => ({ id: t.symbol.toLowerCase(), symbol: t.symbol, name: t.name, issuer: t.issuer,
        blurb: t.symbol === 'UNION' ? 'UnionCoin on LUMA — fuel for humanitarian giving.' : `${t.name} issued on the LUMA Network.` }))];
    }
    return [native, { id: 'union', symbol: 'UNION', name: 'UnionCoin', issuer: cfg.unionIssuer, blurb: 'UnionCoin on the XRP Ledger — fuel for humanitarian giving.' }];
  }, [isLuma, cfg.unionIssuer]);

  const [sel, setSel] = useState(rows[0].id);
  useEffect(() => { setSel(rows[0].id); }, [network]);
  const token = rows.find((r) => r.id === sel) || rows[0];
  const isUnion = token.symbol === 'UNION';

  const [supply, setSupply] = useState<number | null>(null);
  useEffect(() => {
    setSupply(null);
    if (!online || !token.issuer) return;
    let alive = true;
    request('gateway_balances', { account: token.issuer, ledger_index: 'validated' })
      .then((r: any) => { const ob = r?.obligations || {}; const k = Object.keys(ob)[0]; if (alive && k) setSupply(parseFloat(ob[k])); })
      .catch(() => {});
    return () => { alive = false; };
  }, [token.issuer, online, network]);

  const circ = isUnion ? (market.circulating ?? supply) : supply;
  const nat = cfg.native;
  const series = isUnion ? market.priceSeries.map((p) => ({ time: new Date(p.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), value: p.v })) : [];
  const explorer = cfg.explorer;

  return (
    <div className="space-y-8 pb-20">
      <PageHeader eyebrow="Markets" title={<>Live <span className="gradient-text">market</span></>} subtitle={`Real on-ledger data from ${cfg.name}. A dash means the node has nothing to report yet — nothing here is simulated.`} />

      <div className="flex flex-wrap gap-3 p-3 surface rounded-3xl">
        {rows.map((r) => (
          <button key={r.id} onClick={() => setSel(r.id)}
            className={`flex items-center gap-3 px-5 py-3 rounded-2xl border transition-all flex-1 min-w-[140px] text-left ${sel === r.id ? 'text-white border-transparent' : 'border-white/5 text-slate-400 hover:text-white'}`}
            style={sel === r.id ? { background: 'var(--primary-gradient)' } : undefined}>
            <span className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center font-extrabold shrink-0">{r.symbol[0]}</span>
            <span className="min-w-0"><span className="font-extrabold block truncate leading-none">{r.name}</span><span className="text-[10px] tracking-widest opacity-60">{r.symbol}</span></span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 relative overflow-hidden rounded-[2rem] p-8 sm:p-12 border border-white/10 min-h-[320px] flex flex-col justify-between" style={{ background: 'var(--primary-gradient)' }}>
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-[100px] -mr-24 -mt-24 pointer-events-none" />
          <div className="relative flex flex-col md:flex-row justify-between gap-8">
            <div className="space-y-4">
              <div className="p-4 bg-white/15 rounded-3xl border border-white/20 inline-block"><InfinityIcon className="w-12 h-12 text-white" /></div>
              <h2 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-none">{token.name}</h2>
              <p className="text-white/70 max-w-xl">{token.blurb}</p>
            </div>
            <div className="md:text-right">
              <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">{isUnion ? `Price in ${nat} (AMM)` : 'Price'}</span>
              <p className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-none mt-1">{isUnion ? fmtPrice(market.priceNative) : '—'}</p>
              {isUnion && market.priceNative != null && <p className="text-white/60 text-sm mt-2">{nat} per UNION</p>}
            </div>
          </div>
          <div className="relative pt-8 mt-8 border-t border-white/15 text-xs text-white/70 break-all">
            {token.issuer ? <>Issuer <span className="font-mono">{token.issuer}</span></> : 'Native asset — no issuer'}
          </div>
        </div>

        <div className="xl:col-span-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-4">
          <StatCard label="Circulating supply" value={token.native ? '—' : fmtBig(circ)} icon={<Layers className="w-4 h-4" />} hint={token.native ? 'Protocol-defined' : 'gateway_balances'} />
          <StatCard label="AMM liquidity" value={isUnion && market.tvlNative != null ? `${fmtBig(market.tvlNative)} ${nat}` : '—'} icon={<Globe className="w-4 h-4" />} hint="UNION pool, both sides" />
          <StatCard label="Node" value={online ? 'Synced' : 'Offline'} icon={<Activity className="w-4 h-4" />} hint={cfg.name} />
          <a href={explorer} target="_blank" rel="noreferrer" className="surface surface-hover rounded-3xl p-6 flex items-center justify-between font-bold">
            Open {cfg.explorerLabel} <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      <div className="surface rounded-[2rem] p-6 sm:p-10">
        <h3 className="text-xl sm:text-2xl font-extrabold mb-1">{token.symbol} price history</h3>
        <p className="text-slate-500 text-xs mb-6">Samples recorded from the live AMM while this page is open.</p>
        <div className="h-[300px]">
          {series.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <defs><linearGradient id="cv" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="rgb(var(--blue-500))" stopOpacity={0.4} /><stop offset="95%" stopColor="rgb(var(--blue-500))" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis domain={['auto', 'auto']} stroke="#52525b" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#0a0a0e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16 }} />
                <Area type="monotone" dataKey="value" stroke="rgb(var(--blue-500))" strokeWidth={2.5} fill="url(#cv)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 text-sm text-center px-6">
              {isUnion ? 'No AMM price yet — a chart appears once a UNION pool reports live data.' : 'Price history is only shown for tokens with a live pool.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Tokens;
