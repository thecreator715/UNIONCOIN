import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowDownUp, ExternalLink, RefreshCw, Droplets, BookOpen, Wallet, Copy, Check } from 'lucide-react';
import { useChain } from '../chain/ChainContext';
import { LUMA_TOKENS, UNIONCOIN_HEX, UNION_HEX } from '../chain/config';
import { Hero, Panel, MONO, inputCls, labelCls } from '../components/ui';

interface Asset { sym: string; issuer?: string; codes: string[] }

const hex = (s: string) => Array.from(s).map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join('').padEnd(40, '0');
const codesFor = (sym: string) => (sym.length === 3 ? [sym, hex(sym)] : [hex(sym), sym]);
const pf = (v: unknown) => { const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN; return Number.isFinite(n) ? n : null; };
const amt = (x: any): number | null => (typeof x === 'string' ? Number(x) / 1e6 : x && typeof x === 'object' ? pf(x.value) : null);
const fmt = (n: number | null, d = 6) => (n == null ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: d }));

const Trade: React.FC = () => {
  const { network, cfg, isLuma, stats, request } = useChain();
  const union: Asset = useMemo(() => ({ sym: isLuma ? 'UNION' : 'UnionCoin', issuer: cfg.unionIssuer, codes: isLuma ? [UNION_HEX, 'UNION'] : [UNIONCOIN_HEX, 'UnionCoin'] }), [isLuma, cfg]);
  const native: Asset = useMemo(() => ({ sym: cfg.native, codes: [cfg.native] }), [cfg]);
  const others: Asset[] = useMemo(() => (isLuma
    ? LUMA_TOKENS.filter((t) => t.symbol !== 'UNION').map((t) => ({ sym: t.symbol, issuer: t.issuer, codes: codesFor(t.symbol) }))
    : []), [isLuma]);
  const quotes = useMemo(() => [native, ...others], [native, others]);

  const [qi, setQi] = useState(0);
  const [flip, setFlip] = useState(false);
  const [amount, setAmount] = useState('100');
  const [pool, setPool] = useState<{ a: number | null; b: number | null; fee: number | null; state: string }>({ a: null, b: null, fee: null, state: 'idle' });
  const [book, setBook] = useState<{ asks: any[]; bids: any[] }>({ asks: [], bids: [] });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => { setQi(0); setFlip(false); }, [network]);
  const quote = quotes[Math.min(qi, quotes.length - 1)];
  const from = flip ? quote : union, to = flip ? union : quote;

  const spec = (a: Asset, code: string) => (a.issuer ? { currency: code, issuer: a.issuer } : { currency: a.sym });
  const load = useCallback(async () => {
    if (stats.status !== 'online') { setPool({ a: null, b: null, fee: null, state: 'offline' }); setBook({ asks: [], bids: [] }); return; }
    setBusy(true);
    let p: any = { a: null, b: null, fee: null, state: 'none' }; let bk = { asks: [] as any[], bids: [] as any[] };
    for (const qc of quote.codes) {
      for (const uc of union.codes) {
        try {
          const r = await request('amm_info', { asset: spec(union, uc), asset2: spec(quote, qc), ledger_index: 'validated' });
          const amm = r?.amm; if (!amm) continue;
          const sides = [amm.amount, amm.amount2];
          const isU = (x: any) => x && typeof x === 'object' && x.issuer === union.issuer;
          const u = sides.find(isU), o = sides.find((x) => x !== u);
          p = { a: amt(u), b: amt(o), fee: amm.trading_fee != null ? Number(amm.trading_fee) / 1000 : null, state: 'ok' };
          bk = (await orderBook(uc, qc)) || bk; break;
        } catch { /* try next code pair */ }
      }
      if (p.state === 'ok') break;
    }
    if (p.state !== 'ok') {
      for (const qc of quote.codes) for (const uc of union.codes) { const b = await orderBook(uc, qc); if (b && (b.asks.length || b.bids.length)) { bk = b; p.state = 'book'; break; } if (p.state === 'book') break; }
    }
    setPool(p); setBook(bk); setBusy(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.status, request, quote, union]);

  const orderBook = async (uc: string, qc: string) => {
    try {
      const U = spec(union, uc), Q = spec(quote, qc);
      const [a, b] = await Promise.all([
        request('book_offers', { taker_gets: U, taker_pays: Q, limit: 8 }),   // asks: selling UNION
        request('book_offers', { taker_gets: Q, taker_pays: U, limit: 8 }),   // bids: buying UNION
      ]);
      const asks = (a?.offers || []).map((o: any) => { const g = amt(o.TakerGets), p = amt(o.TakerPays); return g && p ? { price: p / g, size: g } : null; }).filter(Boolean);
      const bids = (b?.offers || []).map((o: any) => { const g = amt(o.TakerGets), p = amt(o.TakerPays); return g && p ? { price: g / p, size: p } : null; }).filter(Boolean);
      return { asks, bids };
    } catch { return null; }
  };
  useEffect(() => { load(); }, [load]);

  const price = pool.a && pool.b ? pool.b / pool.a : (book.asks[0]?.price ?? null); // quote per UNION
  const n = pf(amount) ?? 0;
  const est = useMemo(() => {
    if (!n) return null;
    if (pool.a && pool.b) {
      const fee = pool.fee != null ? pool.fee / 100 : 0;
      const [x, y] = flip ? [pool.b, pool.a] : [pool.a, pool.b];
      const inn = n * (1 - fee); const out = (y * inn) / (x + inn);
      const spot = y / x; const impact = (1 - out / (n * spot)) * 100;
      return { out, impact };
    }
    if (price) return { out: flip ? n / price : n * price, impact: null as number | null };
    return null;
  }, [n, pool, flip, price]);

  const summary = `Swap ${fmt(n, 4)} ${from.sym} → ${to.sym} on ${cfg.name}`;
  const copy = () => { navigator.clipboard?.writeText(`${summary}\nUNION issuer: ${cfg.unionIssuer}`); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  return (
    <div className="space-y-4 pb-10">
      <Hero eyebrow={<><ArrowLeftRight className="w-3 h-3" /> {cfg.name} DEX</>}
        title={<>Trade &amp; <span className="gradient-text">Swap</span></>}
        subtitle={`Swap ${union.sym} against ${quotes.map((q) => q.sym).join(', ')} using live ${cfg.short} pool and order-book data. Swaps are signed in ${cfg.walletLabel}.`}
        actions={<a href={cfg.walletUrl} target="_blank" rel="noreferrer" className="btn-primary px-5 py-2.5 rounded-xl font-extrabold text-sm inline-flex items-center gap-2"><Wallet className="w-4 h-4" /> Open {cfg.walletLabel}</a>}
        right={<div className="w-20 h-20 rounded-3xl bg-brand grid place-items-center text-white"><ArrowLeftRight className="w-9 h-9" /></div>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[['Pair', `${union.sym}/${quote.sym}`], ['Price', price != null ? `${fmt(price)} ${quote.sym}` : '—'], ['Pool fee', pool.fee != null ? `${pool.fee}%` : '—'], ['Pool', pool.state === 'ok' ? `${fmt(pool.a, 0)} / ${fmt(pool.b, 2)}` : pool.state === 'offline' ? 'Node offline' : 'No pool']].map(([k, v]) => (
          <div key={k} className="surface hairline px-4 py-3"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">{k}</div><div className="text-sm font-semibold text-white mt-1 truncate" style={MONO}>{v}</div></div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Panel title="Swap" icon={<ArrowDownUp className="w-4 h-4 text-primary" />} meta={cfg.short}>
            <div className="space-y-3">
              <div className="flex gap-2 flex-wrap">{quotes.map((q, i) => (
                <button key={q.sym} onClick={() => setQi(i)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${i === qi ? 'text-white border-primary bg-primary/15' : 'text-zinc-400 border-white/10'}`}>{union.sym}/{q.sym}</button>))}</div>
              <div>
                <label className={labelCls}>You pay · {from.sym}</label>
                <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className={inputCls} style={MONO} />
              </div>
              <div className="flex justify-center"><button onClick={() => setFlip(!flip)} className="btn-ghost w-10 h-10 rounded-xl grid place-items-center text-white" title="Flip"><ArrowDownUp className="w-4 h-4 text-white" /></button></div>
              <div>
                <label className={labelCls}>You receive (est.) · {to.sym}</label>
                <div className={`${inputCls} font-semibold`} style={MONO}>{est ? fmt(est.out) : '—'}</div>
              </div>
              <div className="text-xs text-zinc-500 space-y-1">
                <div className="flex justify-between"><span>Rate</span><span style={MONO}>{price != null ? `1 ${union.sym} = ${fmt(price)} ${quote.sym}` : '—'}</span></div>
                <div className="flex justify-between"><span>Price impact</span><span style={MONO}>{est?.impact != null ? `${est.impact.toFixed(2)}%` : '—'}</span></div>
              </div>
              <a href={cfg.walletUrl} target="_blank" rel="noreferrer" className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2"><ExternalLink className="w-4 h-4" /> Swap in {cfg.walletLabel}</a>
              <button onClick={copy} className="btn-ghost w-full py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2">{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} Copy swap details</button>
              <p className="text-[11px] text-zinc-500">Estimates come from the live pool and can move before your wallet submits the trade.</p>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <Panel title="Liquidity pool" icon={<Droplets className="w-4 h-4 text-primary" />} meta={busy ? 'Loading' : pool.state === 'ok' ? 'AMM live' : pool.state === 'offline' ? 'Offline' : 'No AMM'}
            >
            {pool.state === 'ok' ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-4"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">{union.sym}</div><div className="text-xl font-extrabold text-white mt-1" style={MONO}>{fmt(pool.a, 2)}</div></div>
                <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-4"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">{quote.sym}</div><div className="text-xl font-extrabold gradient-text mt-1" style={MONO}>{fmt(pool.b, 2)}</div></div>
              </div>
            ) : <p className="text-sm text-zinc-500 py-6 text-center">{pool.state === 'offline' ? 'The node is offline, so live pool data can’t load.' : `No ${union.sym}/${quote.sym} AMM pool found on ${cfg.short} yet.`}</p>}
            <button onClick={load} className="btn-ghost mt-4 px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} /> Refresh</button>
          </Panel>

          <Panel title="Order book" icon={<BookOpen className="w-4 h-4 text-primary" />} meta={`${union.sym}/${quote.sym}`}>
            <div className="grid gap-4 md:grid-cols-2">
              {([['Asks · selling ' + union.sym, book.asks, 'text-rose-400'], ['Bids · buying ' + union.sym, book.bids, 'text-emerald-400']] as const).map(([t, rows, c]) => (
                <div key={t}>
                  <div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500 mb-2">{t}</div>
                  {rows.length === 0 ? <p className="text-xs text-zinc-600 py-4">No open offers.</p> : (
                    <div className="space-y-1">{rows.map((r: any, i: number) => (
                      <div key={i} className="flex justify-between text-xs rounded-lg bg-white/[0.03] px-3 py-1.5" style={MONO}><span className={c}>{fmt(r.price)}</span><span className="text-zinc-300">{fmt(r.size, 2)}</span></div>))}</div>
                  )}
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
};

export default Trade;
