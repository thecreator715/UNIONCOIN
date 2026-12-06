import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Droplets, Plus, Minus, Layers, Loader2, CheckCircle2, XCircle, Circle, ExternalLink, RefreshCw } from 'lucide-react';
import { useChain } from '../chain/ChainContext';
import { LUMA_NETWORK_IDS } from '../chain/config';
import { Asset, useAssets, useBalances, amtOf, fmtN, pf } from '../chain/assets';
import { SavedWallet, signAndSubmit, waitValidated, toClassic, sigFig } from '../chain/tx';
import { Panel, Seg, Modal, MONO, inputCls, labelCls } from './ui';

interface Pool { exists: boolean; a: number | null; b: number | null; fee: number | null; lp: number | null; lpCur?: any; total: number | null; codes?: { a: string; b: string }; account?: string }
type Step = { t: string; s: 'wait' | 'run' | 'ok' | 'err' };

const PoolManager: React.FC<{ wallet: SavedWallet }> = ({ wallet }) => {
  const { network, cfg, isLuma, stats, request } = useChain();
  const { union, others, native, all } = useAssets();
  const { bals, reload } = useBalances(wallet, all);
  const tokens = useMemo(() => [union, ...others], [union, others]);
  const pairs = useMemo(() => {
    const out: [Asset, Asset][] = [];
    tokens.forEach((t) => out.push([t, native]));
    for (let i = 0; i < tokens.length; i++) for (let j = i + 1; j < tokens.length; j++) out.push([tokens[i], tokens[j]]);
    return out;
  }, [tokens, native]);
  const [pi, setPi] = useState(0);
  const [tab, setTab] = useState<'deposit' | 'withdraw' | 'create'>('deposit');
  const [a, setA] = useState(''); const [b, setB] = useState(''); const [fee, setFee] = useState('0.5'); const [pct, setPct] = useState('100');
  const [pool, setPool] = useState<Pool>({ exists: false, a: null, b: null, fee: null, lp: null, total: null });
  const [loading, setLoading] = useState(false);
  const [proc, setProc] = useState<null | { steps: Step[]; done: boolean; ok: boolean; msg: string; hash?: string; title: string }>(null);

  useEffect(() => { setPi(0); }, [network]);
  const [A, B] = pairs[Math.min(pi, pairs.length - 1)] || [union, native];

  const spec = (x: Asset, code: string) => (x.issuer ? { currency: code, issuer: x.issuer } : { currency: x.sym });
  const wire = (x: Asset, code: string, v: number) => (x.issuer ? { currency: code, issuer: toClassic(x.issuer), value: sigFig(v) } : String(Math.floor(v * 1e6)));
  const wspec = (x: Asset, code: string) => (x.issuer ? { currency: code, issuer: toClassic(x.issuer) } : { currency: x.sym });

  const load = useCallback(async () => {
    if (stats.status !== 'online') { setPool({ exists: false, a: null, b: null, fee: null, lp: null, total: null }); return; }
    setLoading(true);
    let found: Pool = { exists: false, a: null, b: null, fee: null, lp: null, total: null };
    outer: for (const ca of A.codes) for (const cb of B.codes) {
      try {
        const r = await request('amm_info', { asset: spec(A, ca), asset2: spec(B, cb), account: wallet.address, ledger_index: 'validated' });
        const amm = r?.amm; if (!amm) continue;
        const sides = [amm.amount, amm.amount2];
        const isA = (x: any) => (A.issuer ? x && typeof x === 'object' && x.issuer === A.issuer : typeof x === 'string');
        const sa = sides.find(isA), sb = sides.find((x) => x !== sa);
        found = { exists: true, a: amtOf(sa), b: amtOf(sb), fee: amm.trading_fee != null ? Number(amm.trading_fee) / 1000 : null, lp: pf(amm.lp_token?.value) , lpCur: amm.lp_token, total: null, codes: { a: ca, b: cb }, account: amm.account };
        break outer;
      } catch { /* try next codes */ }
    }
    if (found.exists && found.account) {
      try { const r = await request('amm_info', { amm_account: found.account, ledger_index: 'validated' }); found.total = pf(r?.amm?.lp_token?.value); } catch { /* optional */ }
    }
    setPool(found); setLoading(false);
  }, [A, B, wallet.address, stats.status, request]);
  useEffect(() => { load(); }, [load]);

  const share = pool.lp && pool.total ? (pool.lp / pool.total) * 100 : null;
  const ratio = pool.a && pool.b ? pool.b / pool.a : null;
  useEffect(() => { setA(''); setB(''); }, [pi, tab]);
  const onA = (v: string) => { setA(v); if (tab === 'deposit' && ratio && pf(v)) setB(sigFig(pf(v)! * ratio, 8)); };
  const onB = (v: string) => { setB(v); if (tab === 'deposit' && ratio && pf(v)) setA(sigFig(pf(v)! / ratio, 8)); };
  const nid = isLuma ? LUMA_NETWORK_IDS.mainnet : null;

  const run = async (title: string, steps: string[], work: (set: (i: number, s: Step['s'], msg?: string) => void) => Promise<string | void>) => {
    setProc({ title, steps: steps.map((t, i) => ({ t, s: i === 0 ? 'run' : 'wait' })), done: false, ok: false, msg: '' });
    const set = (i: number, s: Step['s'], msg?: string) => setProc((p) => p && { ...p, steps: p.steps.map((x, j) => (j === i ? { ...x, s } : x)), msg: msg ?? p.msg });
    try {
      const hash = await work(set);
      setProc((p) => p && { ...p, steps: p.steps.map((x) => ({ ...x, s: 'ok' as const })), done: true, ok: true, msg: 'Done.', hash: hash || undefined });
      reload(); load();
    } catch (e: any) { setProc((p) => p && { ...p, steps: p.steps.map((x) => (x.s === 'run' ? { ...x, s: 'err' as const } : x)), done: true, ok: false, msg: e?.message || 'Failed' }); }
  };
  const submit = async (tx: any) => {
    const r = await signAndSubmit(request, wallet.seed, wallet.address, tx, nid);
    if (!r.result?.startsWith('tes') && !r.result?.startsWith('ter')) throw new Error(`${r.result}: ${r.message || 'rejected by the node'}`);
    return r.hash;
  };
  const confirm = async (hash: string) => { const f = await waitValidated(request, hash); if (f !== 'tesSUCCESS') throw new Error(f ? `Ledger result: ${f}` : 'Not confirmed yet. Check your balances shortly.'); };

  const codes = pool.codes || { a: A.codes[0], b: B.codes[0] };
  const needTrust = async (x: Asset, code: string) => {
    if (!x.issuer) return;
    const r = await request('account_lines', { account: wallet.address, peer: x.issuer });
    if (!(r?.lines || []).some((l: any) => l.currency === code)) throw new Error(`Add a trustline for ${x.sym} first (you hold none).`);
  };

  const doCreate = () => run(`Create ${A.sym}/${B.sym} pool`, ['Check balances', 'Sign with your wallet', `Submit to ${cfg.short}`, 'Confirm on the ledger'], async (set) => {
    const va = pf(a), vb = pf(b); if (!va || !vb) throw new Error('Enter both amounts.');
    await needTrust(A, codes.a); await needTrust(B, codes.b);
    if ((bals[A.sym] ?? 0) < va || (bals[B.sym] ?? 0) < vb) throw new Error('Amount is above your balance.');
    set(0, 'ok'); set(1, 'run');
    const st = await request('server_state').catch(() => null);
    const resDrops = String(st?.state?.validated_ledger?.reserve_inc ?? 2000000);
    const tx = { TransactionType: 'AMMCreate', Amount: wire(A, codes.a, va), Amount2: wire(B, codes.b, vb), TradingFee: Math.round((pf(fee) ?? 0.5) * 1000), Fee: resDrops };
    set(1, 'ok'); set(2, 'run');
    const h = await submit(tx); set(2, 'ok'); set(3, 'run'); await confirm(h); return h;
  });
  const doDeposit = () => run(`Deposit to ${A.sym}/${B.sym}`, ['Check balances', 'Sign with your wallet', `Submit to ${cfg.short}`, 'Confirm on the ledger'], async (set) => {
    const va = pf(a), vb = pf(b); if (!va || !vb) throw new Error('Enter both amounts.');
    if ((bals[A.sym] ?? 0) < va || (bals[B.sym] ?? 0) < vb) throw new Error('Amount is above your balance.');
    set(0, 'ok'); set(1, 'run');
    const tx = { TransactionType: 'AMMDeposit', Asset: wspec(A, codes.a), Asset2: wspec(B, codes.b), Amount: wire(A, codes.a, va), Amount2: wire(B, codes.b, vb), Flags: 0x00100000 };
    set(1, 'ok'); set(2, 'run');
    const h = await submit(tx); set(2, 'ok'); set(3, 'run'); await confirm(h); return h;
  });
  const doWithdraw = () => run(`Withdraw from ${A.sym}/${B.sym}`, ['Check position', 'Sign with your wallet', `Submit to ${cfg.short}`, 'Confirm on the ledger'], async (set) => {
    if (!pool.lp || !pool.lpCur) throw new Error('You have no LP tokens in this pool.');
    const p = Math.min(100, Math.max(1, pf(pct) ?? 100));
    set(0, 'ok'); set(1, 'run');
    const tx: any = { TransactionType: 'AMMWithdraw', Asset: wspec(A, codes.a), Asset2: wspec(B, codes.b) };
    if (p >= 100) tx.Flags = 0x00020000;
    else { tx.Flags = 0x00010000; tx.LPTokenIn = { currency: pool.lpCur.currency, issuer: toClassic(pool.lpCur.issuer), value: sigFig(pool.lp * (p / 100), 12) }; }
    set(1, 'ok'); set(2, 'run');
    const h = await submit(tx); set(2, 'ok'); set(3, 'run'); await confirm(h); return h;
  });

  const bal = (x: Asset) => fmtN(bals[x.sym] ?? null, 4);
  const field = (label: string, sym: string, val: string, on: (v: string) => void, balText: string) => (
    <div><label className={`${labelCls} flex justify-between`}><span>{label} · {sym}</span><span className="normal-case tracking-normal" style={MONO}>Balance: {balText}</span></label>
      <input value={val} onChange={(e) => on(e.target.value)} inputMode="decimal" placeholder="0.0" className={inputCls} style={MONO} /></div>
  );

  return (
    <Panel title="Liquidity pools" icon={<Droplets className="w-4 h-4 text-primary" />} meta={loading ? 'Loading' : pool.exists ? 'AMM live' : stats.status === 'online' ? 'No pool yet' : 'Node offline'}>
      <div className="flex gap-2 flex-wrap mb-4">{pairs.map(([x, y], i) => (
        <button key={x.sym + y.sym} onClick={() => setPi(i)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${i === pi ? 'text-white border-primary bg-primary/15' : 'text-zinc-400 border-white/10'}`}>{x.sym}/{y.sym}</button>))}</div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {[[A.sym, pool.exists ? fmtN(pool.a, 2) : '—'], [B.sym, pool.exists ? fmtN(pool.b, 2) : '—'], ['Trading fee', pool.fee != null ? `${pool.fee}%` : '—'], ['Your share', share != null ? `${share.toFixed(share < 0.01 ? 4 : 2)}%` : pool.exists ? '0%' : '—']].map(([k, v]) => (
          <div key={k as string} className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">{k}</div><div className="text-base font-extrabold text-white mt-1" style={MONO}>{v}</div></div>
        ))}
      </div>

      <Seg options={pool.exists ? [{ id: 'deposit', label: 'Deposit' }, { id: 'withdraw', label: 'Withdraw' }] : [{ id: 'create', label: 'Create pool' }]} value={pool.exists ? (tab === 'create' ? 'deposit' : tab) : 'create'} onChange={(v: any) => setTab(v)} />

      <div className="mt-4 space-y-3">
        {!pool.exists && stats.status === 'online' && (<>
          <p className="text-xs text-zinc-400">No {A.sym}/{B.sym} pool exists on {cfg.short}. Create it by depositing both assets; the ratio you enter sets the starting price. A creation fee (one owner reserve) is burned.</p>
          {field('Amount', A.sym, a, onA, bal(A))}
          {field('Amount', B.sym, b, onB, bal(B))}
          <div><label className={labelCls}>Trading fee %</label><input value={fee} onChange={(e) => setFee(e.target.value)} className={inputCls} style={MONO} /></div>
          {pf(a) && pf(b) && <p className="text-xs text-zinc-500" style={MONO}>Starting price: 1 {A.sym} = {fmtN(pf(b)! / pf(a)!)} {B.sym}</p>}
          <button onClick={doCreate} className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2"><Layers className="w-4 h-4" /> Create pool</button>
        </>)}
        {pool.exists && (tab === 'withdraw' ? (<>
          <p className="text-xs text-zinc-400">Your LP tokens: <span className="text-white" style={MONO}>{fmtN(pool.lp, 6)}</span></p>
          <div><label className={labelCls}>Withdraw</label><Seg options={[{ id: '25', label: '25%' }, { id: '50', label: '50%' }, { id: '75', label: '75%' }, { id: '100', label: 'All' }]} value={pct} onChange={setPct} /></div>
          {pool.lp ? <p className="text-xs text-zinc-500" style={MONO}>≈ {fmtN((pool.a! * (pool.lp / (pool.total || pool.lp))) * (pf(pct)! / 100), 4)} {A.sym} + {fmtN((pool.b! * (pool.lp / (pool.total || pool.lp))) * (pf(pct)! / 100), 4)} {B.sym}</p> : null}
          <button onClick={doWithdraw} disabled={!pool.lp} className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40"><Minus className="w-4 h-4" /> Withdraw</button>
        </>) : (<>
          <p className="text-xs text-zinc-400">Deposits are added at the pool's current ratio{ratio ? ` (1 ${A.sym} = ${fmtN(ratio)} ${B.sym})` : ''}.</p>
          {field('Amount', A.sym, a, onA, bal(A))}
          {field('Amount', B.sym, b, onB, bal(B))}
          <button onClick={doDeposit} className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2"><Plus className="w-4 h-4" /> Deposit</button>
        </>))}
        {stats.status !== 'online' && <p className="text-sm text-zinc-500 text-center py-4">Connect to the {cfg.short} node to manage pools.</p>}
        <button onClick={() => { load(); reload(); }} className="btn-ghost px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
      </div>

      {proc && (
        <Modal title={proc.done ? (proc.ok ? 'Complete' : 'Failed') : 'Processing'} sub={proc.title} onClose={() => proc.done && setProc(null)}>
          <div className="space-y-2 mt-2">{proc.steps.map((st) => (
            <div key={st.t} className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
              {st.s === 'run' ? <Loader2 className="w-4 h-4 text-primary animate-spin" /> : st.s === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : st.s === 'err' ? <XCircle className="w-4 h-4 text-rose-400" /> : <Circle className="w-4 h-4 text-zinc-600" />}
              <span className={`text-sm ${st.s === 'wait' ? 'text-zinc-500' : 'text-white'}`}>{st.t}</span></div>))}</div>
          {proc.msg && <p className={`text-xs mt-3 ${proc.ok ? 'text-emerald-400' : proc.done ? 'text-rose-400' : 'text-zinc-400'}`}>{proc.msg}</p>}
          {proc.hash && <a href={`${cfg.explorer}/transactions/${proc.hash}`} target="_blank" rel="noreferrer" className="text-xs text-primary inline-flex items-center gap-1 mt-2"><ExternalLink className="w-3 h-3" /> View on {cfg.explorerLabel}</a>}
          {proc.done && <button onClick={() => setProc(null)} className="btn-primary w-full mt-4 py-3 rounded-xl font-extrabold">Close</button>}
        </Modal>
      )}
    </Panel>
  );
};
export default PoolManager;
