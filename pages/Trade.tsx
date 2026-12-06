import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowDownUp, ExternalLink, RefreshCw, Droplets, BookOpen, Wallet, Copy, Check } from 'lucide-react';
import { useChain } from '../chain/ChainContext';
import { LUMA_TOKENS, UNIONCOIN_HEX, UNION_HEX } from '../chain/config';
import { Hero, Panel, Seg, Modal, MONO, inputCls, labelCls } from '../components/ui';
import { LUMA_NETWORK_IDS } from '../chain/config';
import { loadWallets, activeAddress, signAndSubmit, waitValidated, toClassic, sigFig, SavedWallet } from '../chain/tx';
import PoolManager from '../components/PoolManager';
import { Loader2, CheckCircle2, XCircle, Circle } from 'lucide-react';

interface Asset { sym: string; issuer?: string; codes: string[] }

const hex = (s: string) => Array.from(s).map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join('').padEnd(40, '0');
const codesFor = (sym: string) => (sym.length === 3 ? [sym, hex(sym)] : [hex(sym), sym]);
const pf = (v: unknown) => { const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN; return Number.isFinite(n) ? n : null; };
const amt = (x: any): number | null => (typeof x === 'string' ? Number(x) / 1e6 : x && typeof x === 'object' ? pf(x.value) : null);
const fmt = (n: number | null, d = 6) => (n == null ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: d }));

const REWARD_API = 'https://union-rewards.aixalpha.workers.dev';
const REWARD_WALLET = 'rphatRpwXcPAo7CVm46dC78JAQ6kLMqb2M';
const Trade: React.FC<{ onNavigate?: (p: string) => void }> = ({ onNavigate }) => {
  const { network, cfg, isLuma, stats, request } = useChain();
  const [disc, setDisc] = useState<Record<string, string[]>>({});
  const dedupe = (a: string[]) => Array.from(new Set(a));
  const union: Asset = useMemo(() => ({ sym: isLuma ? 'UNION' : 'UnionCoin', issuer: cfg.unionIssuer, codes: dedupe([...(disc[cfg.unionIssuer] || []), ...(isLuma ? [UNION_HEX, 'UNION'] : [UNIONCOIN_HEX, 'UnionCoin'])]) }), [isLuma, cfg, disc]);
  const native: Asset = useMemo(() => ({ sym: cfg.native, codes: [cfg.native] }), [cfg]);
  const others: Asset[] = useMemo(() => (isLuma
    ? LUMA_TOKENS.filter((t) => t.symbol !== 'UNION').map((t) => ({ sym: t.symbol, issuer: t.issuer, codes: dedupe([...(disc[t.issuer] || []), ...codesFor(t.symbol)]) }))
    : []), [isLuma, disc]);
  const quotes = useMemo(() => [native, ...others], [native, others]);

  // Read the real on-chain currency codes straight from each issuer, instead of guessing
  useEffect(() => {
    if (stats.status !== 'online') return;
    let alive = true;
    (async () => {
      const out: Record<string, string[]> = {};
      for (const a of [union, ...others]) {
        try { const r = await request('gateway_balances', { account: a.issuer, ledger_index: 'validated' }); out[a.issuer!] = Object.keys(r?.obligations || {}); } catch { /* keep defaults */ }
      }
      if (alive) setDisc((d) => ({ ...d, ...out }));
    })();
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [network, stats.status, request]);

  const [qi, setQi] = useState(0);
  const [flip, setFlip] = useState(false);
  const [amount, setAmount] = useState('100');
  const [pool, setPool] = useState<{ a: number | null; b: number | null; fee: number | null; state: string; lp?: number | null; total?: number | null }>({ a: null, b: null, fee: null, state: 'idle' });
  const [book, setBook] = useState<{ asks: any[]; bids: any[] }>({ asks: [], bids: [] });
  const [busy, setBusy] = useState(false);
  const [codes, setCodes] = useState<{ u: string; q: string } | null>(null);
  const [wallets, setWallets] = useState<SavedWallet[]>([]);
  const [wAddr, setWAddr] = useState<string | null>(null);
  const [bals, setBals] = useState<Record<string, number | null>>({});
  const [slip, setSlip] = useState('1');
  const [proc, setProc] = useState<null | { steps: { t: string; s: 'wait' | 'run' | 'ok' | 'err' }[]; done: boolean; ok: boolean; msg: string; hash?: string }>(null);

  useEffect(() => { setQi(0); setFlip(false); const ws = loadWallets(network); setWallets(ws); const a = activeAddress(network); setWAddr(ws.find((x) => x.address === a)?.address ?? ws[0]?.address ?? null); }, [network]);
  const wallet = wallets.find((x) => x.address === wAddr) || null;
  const isRewardWallet = !!wallet && toClassic(wallet.address) === REWARD_WALLET;
  const quote = quotes[Math.min(qi, quotes.length - 1)];
  const from = flip ? quote : union, to = flip ? union : quote;

  const spec = (a: Asset, code: string) => (a.issuer ? { currency: code, issuer: a.issuer } : { currency: a.sym });
  const load = useCallback(async () => {
    if (stats.status !== 'online') { setPool({ a: null, b: null, fee: null, state: 'offline' }); setBook({ asks: [], bids: [] }); return; }
    setBusy(true);
    setCodes(null);
    let p: any = { a: null, b: null, fee: null, state: 'none' }; let bk = { asks: [] as any[], bids: [] as any[] };
    for (const qc of quote.codes) {
      for (const uc of union.codes) {
        try {
          const r = await request('amm_info', { asset: spec(union, uc), asset2: spec(quote, qc), ...(wallet ? { account: wallet.address } : {}), ledger_index: 'validated' });
          const amm = r?.amm; if (!amm) continue;
          const sides = [amm.amount, amm.amount2];
          const isU = (x: any) => x && typeof x === 'object' && x.issuer === union.issuer;
          const u = sides.find(isU), o = sides.find((x) => x !== u);
          setCodes({ u: uc, q: qc }); p = { a: amt(u), b: amt(o), fee: amm.trading_fee != null ? Number(amm.trading_fee) / 1000 : null, state: 'ok', lp: wallet ? pf(amm.lp_token?.value) : null, total: null };
          try { const t = await request('amm_info', { amm_account: amm.account, ledger_index: 'validated' }); p.total = pf(t?.amm?.lp_token?.value); } catch { /* optional */ }
          bk = (await orderBook(uc, qc)) || bk; break;
        } catch { /* try next code pair */ }
      }
      if (p.state === 'ok') break;
    }
    if (p.state !== 'ok') {
      for (const qc of quote.codes) for (const uc of union.codes) { const b = await orderBook(uc, qc); if (b && (b.asks.length || b.bids.length)) { bk = b; p.state = 'book'; setCodes({ u: uc, q: qc }); break; } if (p.state === 'book') break; }
    }
    setPool(p); setBook(bk); setBusy(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats.status, request, quote, union, wallet?.address]);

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
    const toUnion = flip; // receiving UNION when flipped
    let out: number | null = null, impact: number | null = null, spot: number | null = null, feePaid = 0, depth: number | null = null, route = 'Order book';
    if (pool.a && pool.b) {
      const fee = pool.fee != null ? pool.fee / 100 : 0;
      const [x, y] = flip ? [pool.b, pool.a] : [pool.a, pool.b];
      const inn = n * (1 - fee); out = (y * inn) / (x + inn);
      spot = y / x; impact = (1 - out / (n * spot)) * 100; feePaid = n * fee; depth = (n / x) * 100; route = 'AMM pool + order book (best price)';
    } else if (price) { out = flip ? n / price : n * price; spot = flip ? 1 / price : price; route = 'Order book'; }
    if (out == null) return null;
    const unionSwapped = toUnion ? out : n;
    return { out, impact, spot, exec: out / n, feePaid, depth, route, reward: isRewardWallet ? 0 : unionSwapped * 0.01 };
  }, [n, pool, flip, price, isRewardWallet]);


  const loadBals = useCallback(async () => {
    if (!wallet || stats.status !== 'online') { setBals({}); return; }
    const out: Record<string, number | null> = {};
    try { const i = await request('account_info', { account: wallet.address, ledger_index: 'validated' }); out[native.sym] = Number(i.account_data.Balance) / 1e6; } catch { out[native.sym] = null; }
    for (const a of [union, ...others]) {
      try {
        const r = await request('account_lines', { account: wallet.address, peer: a.issuer });
        const l = (r?.lines || []).find((x: any) => a.codes.includes(x.currency));
        out[a.sym] = l ? Number(l.balance) : 0;
      } catch { out[a.sym] = null; }
    }
    setBals(out);
  }, [wallet, stats.status, request, union, others, native]);
  useEffect(() => { loadBals(); }, [loadBals]);

  const fromBal = bals[from.sym] ?? null, toBal = bals[to.sym] ?? null;
  const isNative = (a: Asset) => !a.issuer;
  const reserveKeep = (stats.reserveBase ?? 1) + 0.5;
  const maxIn = () => { if (fromBal == null) return; const v = isNative(from) ? Math.max(0, fromBal - reserveKeep) : fromBal; setAmount(sigFig(v, 10)); };
  const overBal = fromBal != null && n > fromBal;
  const canSwap = !!wallet && !!codes && n > 0 && !!est && !overBal && stats.status === 'online';

  const asset = (a: Asset, code: string, v: number) => (isNative(a) ? String(Math.floor(v * 1e6)) : { currency: code, issuer: toClassic(a.issuer!), value: sigFig(v) });

  const doSwap = async () => {
    if (!wallet || !codes || !est) return;
    const step = (i: number, s: 'run' | 'ok' | 'err', msg?: string) => setProc((p) => p && { ...p, steps: p.steps.map((x, j) => (j === i ? { ...x, s } : x)), msg: msg ?? p.msg });
    const fail = (i: number, msg: string) => setProc((p) => p && { ...p, steps: p.steps.map((x, j) => (j === i ? { ...x, s: 'err' } : x)), done: true, ok: false, msg });
    setProc({ steps: [{ t: 'Check balances & trustline', s: 'run' }, { t: 'Sign with your wallet', s: 'wait' }, { t: `Submit to ${cfg.short}`, s: 'wait' }, { t: 'Confirm on the ledger', s: 'wait' }], done: false, ok: false, msg: '' });
    const nid = isLuma ? LUMA_NETWORK_IDS.mainnet : null;
    try {
      const fromCode = flip ? codes.q : codes.u, toCode = flip ? codes.u : codes.q;
      // 1. trustline for the asset we receive
      if (!isNative(to)) {
        const lines = await request('account_lines', { account: wallet.address, peer: to.issuer });
        const has = (lines?.lines || []).some((l: any) => l.currency === toCode);
        if (!has) {
          step(0, 'run', 'Adding a trustline for ' + to.sym);
          const t = await signAndSubmit(request, wallet.seed, wallet.address, { TransactionType: 'TrustSet', LimitAmount: { currency: toCode, issuer: toClassic(to.issuer!), value: '1000000000000' }, Flags: 0x00020000 }, nid);
          if (!t.result?.startsWith('tes') && t.result !== 'tecDUPLICATE') return fail(0, `Trustline failed: ${t.result} ${t.message || ''}`);
          await waitValidated(request, t.hash);
        }
      }
      step(0, 'ok'); step(1, 'run');
      // Same method as LOVE's swap: an OfferCreate that crosses the AMM pool and the order book, immediate-or-cancel
      if (!(est.out > 0)) return fail(1, 'No live price for this pair right now, so nothing was sent.');
      const minOut = est.out * (1 - Number(slip) / 100);
      const tx: any = { TransactionType: 'OfferCreate', Flags: 0x00020000 | 0x00080000, TakerGets: asset(from, fromCode, n), TakerPays: asset(to, toCode, minOut) };
      step(1, 'ok'); step(2, 'run');
      const r = await signAndSubmit(request, wallet.seed, wallet.address, tx, nid);
      if (!r.result || !(r.result.startsWith('tes') || r.result.startsWith('ter'))) return fail(2, `${r.result}: ${r.message || 'rejected by the node'}`);
      step(2, 'ok'); step(3, 'run');
      const fin = await waitValidated(request, r.hash);
      if (fin === 'tecKILLED') fail(3, 'Nothing could be filled at your price limit (the pool price moved or liquidity is thin). Nothing was swapped; raise slippage or try a smaller amount.');
      else if (fin === 'tesSUCCESS') {
        const base = `Swapped ${fmt(n, 4)} ${from.sym} for ${to.sym}.`;
        setProc((p) => p && { ...p, steps: p.steps.map((x) => ({ ...x, s: 'ok' as const })), done: true, ok: true, msg: isRewardWallet ? base + ' No reward: this is the reward wallet.' : base + ' Sending your 1% UNION reward…', hash: r.hash });
        loadBals(); load();
        if (!isRewardWallet) {
          try {
            const rr = await fetch(REWARD_API + '/claim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ network, hash: r.hash, account: wallet.address }) });
            const j = await rr.json();
            const m = j.ok ? (j.reward ? `${base} 1% reward of ${fmt(j.reward, 6)} ${union.sym} sent to your wallet.` : `${base} ${j.skipped || 'No reward due.'}`) : `${base} Reward not sent: ${j.error || 'try again shortly'}.`;
            setProc((p) => p && { ...p, msg: m }); loadBals();
          } catch { setProc((p) => p && { ...p, msg: `${base} Reward service unreachable; your swap itself completed.` }); }
        }
      }
      else if (fin) fail(3, `Ledger result: ${fin}. No funds were swapped.`);
      else fail(3, 'Not confirmed yet. Check your balance in a moment.');
    } catch (e: any) { fail(1, e?.message || 'Swap failed'); }
  };

  const summary = `Swap ${fmt(n, 4)} ${from.sym} → ${to.sym} on ${cfg.name}`;

  return (
    <div className="space-y-4 pb-10">
      <Hero eyebrow={<><ArrowLeftRight className="w-3 h-3" /> {cfg.name} DEX</>}
        title={<>Trade &amp; <span className="gradient-text">Swap</span></>}
        subtitle={`Swap ${union.sym} against ${quotes.map((q) => q.sym).join(', ')} using live ${cfg.short} pool and order-book data. Swaps are signed with the wallet you connected on the Wallet page.`}
        actions={<button onClick={() => onNavigate && onNavigate('wallet')} className="btn-primary px-5 py-2.5 rounded-xl font-extrabold text-sm inline-flex items-center gap-2"><Wallet className="w-4 h-4" /> {wallet ? 'Manage wallet' : 'Connect wallet'}</button>}
        right={<div className="w-20 h-20 rounded-3xl bg-brand grid place-items-center text-white"><ArrowLeftRight className="w-9 h-9" /></div>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[['Pair', `${union.sym}/${quote.sym}`], ['Price', price != null ? `${fmt(price)} ${quote.sym}` : '—'], ['Pool fee', pool.fee != null ? `${pool.fee}%` : '—'], ['Pool', pool.state === 'ok' ? `${fmt(pool.a, 0)} / ${fmt(pool.b, 2)}` : pool.state === 'offline' ? 'Node offline' : 'No pool']].map(([k, v]) => (
          <div key={k} className="surface hairline px-4 py-3"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">{k}</div><div className="text-sm font-semibold text-white mt-1 truncate" style={MONO}>{v}</div></div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-3 order-2 lg:order-1 flex flex-col">
          <div className="flex flex-col gap-3 flex-1">
            {(() => {
              const asks = book.asks.slice(0, 6), bids = book.bids.slice(0, 6);
              const bestAsk = book.asks[0]?.price ?? null, bestBid = book.bids[0]?.price ?? null;
              const spread = bestAsk != null && bestBid != null ? bestAsk - bestBid : null;
              const mid = bestAsk != null && bestBid != null ? (bestAsk + bestBid) / 2 : null;
              const rowsOf = (rows: any[], tone: 'rose' | 'emerald') => Array.from({ length: 6 }, (_, i) => rows[i]).map((r, i) => (
                <div key={i} className={`flex-1 flex items-center justify-between text-xs rounded-md px-2.5 py-1.5 ${tone === 'rose' ? 'bg-rose-500/[0.10]' : 'bg-emerald-500/[0.10]'}`} style={MONO}>
                  <span className={tone === 'rose' ? 'text-rose-400' : 'text-emerald-400'}>{r ? fmt(r.price) : '—'}</span><span className="text-zinc-300">{r ? fmt(r.size, 0) : '—'}</span></div>));
              return (<>
                <Panel title="Sells" fill className="flex-1" icon={<BookOpen className="w-4 h-4 text-rose-400" />} meta={`${union.sym}/${quote.sym}`}>
                  <div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500 mb-1.5 flex justify-between"><span>Price ({quote.sym})</span><span>Size ({union.sym})</span></div>
                  <div className="flex flex-col gap-1 flex-1">{rowsOf([...Array(6 - asks.length).fill(undefined), ...[...asks].reverse()], 'rose')}</div>
                </Panel>
                <div className="surface hairline px-4 py-3 shrink-0">
                  <div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500 mb-1.5">Spread</div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs" style={MONO}>
                    <span className="text-zinc-500">Best sell</span><span className="text-rose-400 text-right">{bestAsk != null ? fmt(bestAsk) : '—'}</span>
                    <span className="text-zinc-500">Best buy</span><span className="text-emerald-400 text-right">{bestBid != null ? fmt(bestBid) : '—'}</span>
                    <span className="text-zinc-500">Spread</span><span className="text-white text-right">{spread != null ? `${fmt(spread)} (${mid ? ((spread / mid) * 100).toFixed(2) : '0'}%)` : '—'}</span>
                    <span className="text-zinc-500">Pool / mid</span><span className="text-white text-right">{price != null ? fmt(price) : '—'}</span>
                  </div>
                </div>
                <Panel title="Buys" fill className="flex-1" icon={<BookOpen className="w-4 h-4 text-emerald-400" />} meta={`${union.sym}/${quote.sym}`}>
                  <div className="flex flex-col gap-1 flex-1">{rowsOf(bids, 'emerald')}</div>
                  {!bids.length && <p className="text-[11px] text-zinc-500 mt-2">No open buy offers yet. Swaps still fill from the AMM pool.</p>}
                </Panel>
              </>);
            })()}
          </div>
        </div>

        <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col [&>section]:flex-1">
          <Panel title="Swap" fill icon={<ArrowDownUp className="w-4 h-4 text-primary" />} meta={cfg.short}>
            <div className="space-y-3">
              <div className="flex gap-2 flex-wrap">{quotes.map((q, i) => (
                <button key={q.sym} onClick={() => setQi(i)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${i === qi ? 'text-white border-primary bg-primary/15' : 'text-zinc-400 border-white/10'}`}>{union.sym}/{q.sym}</button>))}</div>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 flex items-center justify-between gap-2 text-xs">
                {wallet ? (<><div className="min-w-0"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">Connected wallet</div><div className="text-white truncate" style={MONO}>{wallet.address.slice(0, 7)}…{wallet.address.slice(-5)}</div></div>
                  {wallets.length > 1 && <select value={wAddr || ''} onChange={(e) => setWAddr(e.target.value)} className="bg-transparent text-zinc-300 text-xs border border-white/10 rounded-lg px-2 py-1">{wallets.map((w2) => <option key={w2.address} value={w2.address} className="bg-black">{w2.address.slice(0, 6)}…{w2.address.slice(-4)}</option>)}</select>}</>)
                  : (<><span className="text-zinc-400">No wallet connected</span><button onClick={() => onNavigate && onNavigate('wallet')} className="btn-primary px-3 py-1.5 rounded-lg font-bold">Open Wallet</button></>)}
              </div>
              <div>
                <label className={`${labelCls} flex justify-between`}><span>You pay · {from.sym}</span><span className="normal-case tracking-normal">Balance: <button onClick={maxIn} className="text-primary font-bold" style={MONO}>{fmt(fromBal, 4)}</button></span></label>
                <div className="relative"><input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className={`${inputCls} pr-16`} style={MONO} /><button onClick={maxIn} className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-extrabold tracking-widest text-primary px-2 py-1 rounded-md border border-primary/30">MAX</button></div>
                {overBal && <p className="text-[11px] text-rose-400 mt-1">Amount is above your balance.</p>}
              </div>
              <div className="flex justify-center"><button onClick={() => setFlip(!flip)} className="w-10 h-10 rounded-xl grid place-items-center border border-white/20 bg-white/10 hover:bg-white/15" title="Flip"><ArrowDownUp size={16} color="#ffffff" /></button></div>
              <div>
                <label className={`${labelCls} flex justify-between`}><span>You receive (est.) · {to.sym}</span><span className="normal-case tracking-normal" style={MONO}>Balance: {fmt(toBal, 4)}</span></label>
                <div className={`${inputCls} font-semibold`} style={MONO}>{est ? fmt(est.out) : '—'}</div>
              </div>
              <div className="text-xs text-zinc-500 space-y-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                <div className="flex justify-between items-center"><span>Slippage</span><div className="w-52"><Seg options={[{ id: '0.5', label: '0.5%' }, { id: '1', label: '1%' }, { id: '3', label: '3%' }]} value={slip} onChange={setSlip} /></div></div>
                {([
                  ['Expected received', est ? `${fmt(est.out)} ${to.sym}` : '—'],
                  ['Min received', est ? `${fmt(est.out * (1 - Number(slip) / 100))} ${to.sym}` : '—'],
                  ['Spot price', est?.spot != null ? `1 ${from.sym} = ${fmt(est.spot)} ${to.sym}` : '—'],
                  ['Execution price', est ? `1 ${from.sym} = ${fmt(est.exec)} ${to.sym}` : '—'],
                  ['Price impact', est?.impact != null ? `${est.impact.toFixed(3)}%` : '—'],
                  ['Pool fee paid', est && pool.fee != null ? `${fmt(est.feePaid, 6)} ${from.sym} (${pool.fee}%)` : '—'],
                  ['Share of pool', est?.depth != null ? `${est.depth.toFixed(3)}%` : '—'],
                  ['Network fee', `~0.00001 ${cfg.native}`],
                  ['Route', est?.route ?? '—'],
                ] as [string, string][]).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3"><span>{k}</span><span className={`text-right ${k === 'Price impact' && est?.impact != null && est.impact > 3 ? 'text-rose-400' : 'text-zinc-300'}`} style={MONO}>{v}</span></div>))}
                <div className="flex justify-between gap-3 pt-1.5 border-t border-white/[0.06]"><span className="text-emerald-400 font-bold">1% UNION reward</span><span className="text-emerald-400 text-right" style={MONO}>{isRewardWallet ? 'Skipped (reward wallet)' : est ? `${fmt(est.reward, 6)} ${union.sym}` : '—'}</span></div>
                {est?.impact != null && est.impact > 3 && <div className="text-rose-400">High price impact — the pool is thin for this size. Consider a smaller amount.</div>}
                {est && n > 0 && Number(slip) / 100 < (est.impact ?? 0) / 100 && <div className="text-amber-400">Your slippage is below the price impact, so this swap would likely be refused.</div>}
              </div>
              <button onClick={doSwap} disabled={!canSwap} className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40"><ArrowLeftRight className="w-4 h-4" /> {!wallet ? 'Connect a wallet' : !codes ? 'No liquidity route' : 'Swap'}</button>
              <p className="text-[11px] text-zinc-500">Signed locally with your Wallet-page key and submitted straight to {cfg.short}. Estimates move with the pool.</p>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-3 order-3 flex flex-col [&>section]:flex-1">
          <Panel title="Liquidity pool" fill icon={<Droplets className="w-4 h-4 text-primary" />} meta={busy ? 'Loading' : pool.state === 'ok' ? 'AMM live' : pool.state === 'offline' ? 'Offline' : 'No AMM'}
            >
            {(
              <div className="grid grid-cols-2 lg:grid-cols-1 auto-rows-fr gap-2.5 flex-1">
                {(() => { const share: number | null = pool.lp && pool.total ? (pool.lp / pool.total) * 100 : null; const tiles: [string, string, boolean][] = [
                  [`Pool ${union.sym}`, fmt(pool.a, 2), false], [`Pool ${quote.sym}`, fmt(pool.b, 2), true],
                  ['Your LP tokens', wallet ? fmt(pool.lp ?? 0, 6) : 'Connect wallet', false], ['Your pool share', share != null ? `${share.toFixed(share < 0.01 ? 4 : 2)}%` : wallet ? '0%' : '—', false],
                  ['Your position', share != null && pool.a != null && pool.b != null ? `${fmt(pool.a * share / 100, 2)} ${union.sym} + ${fmt(pool.b * share / 100, 2)} ${quote.sym}` : '—', false],
                  ['Total LP tokens', fmt(pool.total ?? null, 2), false], ['Trading fee', pool.fee != null ? `${pool.fee}%` : '—', false]];
                  return tiles.map(([k, v, g], i) => (<div key={k} className={`rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5 min-w-0 ${i === 4 ? 'col-span-2 lg:col-span-1' : ''}`}><div className="text-[10px] tracking-[0.12em] uppercase font-bold text-zinc-500 truncate">{k}</div><div className={`text-sm font-extrabold mt-0.5 break-words ${g ? 'gradient-text' : 'text-white'}`} style={MONO}>{v}</div></div>)); })()}
              </div>
            )}
            {pool.state !== 'ok' && <p className="text-xs text-zinc-500 mt-3 text-center">{pool.state === 'offline' ? 'The node is offline, so live pool data can’t load.' : `No ${union.sym}/${quote.sym} AMM pool found on ${cfg.short} yet.`}</p>}
            <button onClick={load} className="btn-ghost mt-4 px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} /> Refresh</button>
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {([['Sells · asks selling ' + union.sym, book.asks, 'text-rose-400'], ['Buys · bids buying ' + union.sym, book.bids, 'text-emerald-400']] as const).map(([t, rows, c]) => (
          <Panel key={t} title={t} icon={<BookOpen className="w-4 h-4 text-primary" />} meta={`${union.sym}/${quote.sym}`}>
            {rows.length === 0 ? <p className="text-xs text-zinc-600 py-4">No open offers.</p> : (
              <div className="space-y-1">{rows.map((r: any, i: number) => (
                <div key={i} className="flex justify-between text-xs rounded-lg bg-white/[0.03] px-3 py-1.5" style={MONO}><span className={c}>{fmt(r.price)}</span><span className="text-zinc-300">{fmt(r.size, 2)}</span></div>))}</div>
            )}
          </Panel>))}
      </div>

      <PoolManager wallet={wallet} onlyUnion />
      {proc && (
        <Modal title={proc.done ? (proc.ok ? 'Swap complete' : 'Swap failed') : 'Processing swap'} sub={summary} onClose={() => proc.done && setProc(null)}>
          <div className="space-y-2 mt-2">
            {proc.steps.map((st) => (
              <div key={st.t} className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
                {st.s === 'run' ? <Loader2 className="w-4 h-4 text-primary animate-spin" /> : st.s === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : st.s === 'err' ? <XCircle className="w-4 h-4 text-rose-400" /> : <Circle className="w-4 h-4 text-zinc-600" />}
                <span className={`text-sm ${st.s === 'wait' ? 'text-zinc-500' : 'text-white'}`}>{st.t}</span>
              </div>))}
          </div>
          {proc.msg && <p className={`text-xs mt-3 ${proc.ok ? 'text-emerald-400' : proc.done ? 'text-rose-400' : 'text-zinc-400'}`}>{proc.msg}</p>}
          {proc.hash && <a href={`${cfg.explorer}/tx/${proc.hash}`} target="_blank" rel="noreferrer" className="text-xs text-primary inline-flex items-center gap-1 mt-2"><ExternalLink className="w-3 h-3" /> View on {cfg.explorerLabel}</a>}
          {proc.done && <button onClick={() => setProc(null)} className="btn-primary w-full mt-4 py-3 rounded-xl font-extrabold">Close</button>}
        </Modal>
      )}
    </div>
  );
};

export default Trade;
