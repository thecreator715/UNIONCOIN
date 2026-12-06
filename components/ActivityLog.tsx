import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { History, RefreshCw, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Layers, KeyRound, Circle, ExternalLink, Copy, ChevronDown } from 'lucide-react';
import { useChain } from '../chain/ChainContext';
import { toClassic } from '../chain/tx';
import { Panel, Seg, Modal, MONO } from './ui';

type Ch = { cur: string; issuer?: string; delta: number };
interface Row { hash: string; type: string; kind: 'in' | 'out' | 'swap' | 'pool' | 'trust' | 'other'; title: string; sub: string; result: string; ok: boolean; ts: number | null; ledger: number | null; changes: Ch[]; fee: number; tx: any; meta: any; validated: boolean }

const RIPPLE_EPOCH = 946684800;
const niceCur = (c: string, native: string) => {
  if (!c || c === 'XRP') return native;
  if (c.length === 40) { const s = (c.match(/../g) || []).map((h) => String.fromCharCode(parseInt(h, 16))).join('').replace(/\0+$/g, ''); return /^[\x20-\x7e]+$/.test(s) && s ? s : c.slice(0, 6) + '…'; }
  return c;
};
const fmt = (n: number, d = 6) => n.toLocaleString(undefined, { maximumFractionDigits: d });
const short = (a?: string) => (a ? `${a.slice(0, 7)}…${a.slice(-5)}` : '—');
const hexText = (h?: string) => { if (!h) return ''; try { return (h.match(/../g) || []).map((x) => String.fromCharCode(parseInt(x, 16))).join(''); } catch { return h; } };
const amtParts = (a: any, native: string) => (a == null ? null : typeof a === 'string' ? { cur: native, value: Number(a) / 1e6 } : { cur: niceCur(a.currency, native), value: Number(a.value), issuer: a.issuer as string });
const amtText = (a: any, native: string) => { const p = amtParts(a, native); return p ? `${fmt(p.value)} ${p.cur}` : '—'; };

export function parse(x: any, me: string, native: string): Row | null {
  const tx = x.tx || x.tx_json || x.tx_blob_json; if (!tx) return null;
  const meta = x.meta || x.metaData || {};
  const hash = x.hash || tx.hash || x.tx?.hash; if (!hash) return null;
  const mine = (a?: string) => !!a && toClassic(a) === me;
  const changes: Ch[] = [];
  let feeSpent = 0;
  for (const n of meta.AffectedNodes || []) {
    const o = n.ModifiedNode || n.CreatedNode || n.DeletedNode; if (!o) continue;
    const fin = o.FinalFields || o.NewFields || {}, prev = o.PreviousFields || {};
    if (o.LedgerEntryType === 'AccountRoot' && mine(fin.Account)) {
      const after = n.DeletedNode ? 0 : Number(fin.Balance), before = n.CreatedNode ? 0 : prev.Balance != null ? Number(prev.Balance) : Number(fin.Balance);
      let d = (after - before) / 1e6;
      if (mine(tx.Account)) { feeSpent = Number(tx.Fee || 0) / 1e6; d += feeSpent; }
      if (Math.abs(d) > 1e-9) changes.push({ cur: native, delta: d });
    }
    if (o.LedgerEntryType === 'RippleState') {
      const hi = fin.HighLimit?.issuer, lo = fin.LowLimit?.issuer;
      if (!mine(hi) && !mine(lo)) continue;
      const sign = mine(lo) ? 1 : -1, peer = mine(lo) ? hi : lo;
      const after = n.DeletedNode ? 0 : Number(fin.Balance?.value) * sign;
      const before = n.CreatedNode ? 0 : (prev.Balance ? Number(prev.Balance.value) : Number(fin.Balance?.value)) * sign;
      const d = after - before; if (Math.abs(d) > 1e-12) changes.push({ cur: niceCur(fin.Balance?.currency, native), issuer: peer, delta: d });
    }
  }
  const result = meta.TransactionResult || x.engine_result || '—';
  const type = tx.TransactionType as string;
  const ts = tx.date != null ? (tx.date + RIPPLE_EPOCH) * 1000 : x.close_time_iso ? Date.parse(x.close_time_iso) : null;
  const outs = changes.filter((c) => c.delta < 0), ins = changes.filter((c) => c.delta > 0);
  const line = (c: Ch) => `${c.delta > 0 ? '+' : '−'}${fmt(Math.abs(c.delta), 6)} ${c.cur}`;
  let kind: Row['kind'] = 'other', title = type, sub = '';
  if (type === 'Payment') {
    const sent = mine(tx.Account), got = mine(tx.Destination);
    if (sent && got) { kind = 'swap'; title = 'Swap (self payment)'; sub = changes.map(line).join(' · '); }
    else if (sent) { kind = 'out'; title = 'Sent'; sub = `${amtText(meta.delivered_amount ?? tx.Amount, native)} → ${short(tx.Destination)}`; }
    else if (got) { kind = 'in'; title = 'Received'; sub = `${amtText(meta.delivered_amount ?? tx.Amount, native)} ← ${short(tx.Account)}`; }
    else { title = 'Payment'; sub = changes.map(line).join(' · '); }
  } else if (type === 'OfferCreate') { kind = 'swap'; title = 'Swap / offer'; sub = outs.length && ins.length ? `Paid ${outs.map((c) => `${fmt(-c.delta)} ${c.cur}`).join(', ')} · got ${ins.map((c) => `${fmt(c.delta)} ${c.cur}`).join(', ')}` : `${amtText(tx.TakerGets, native)} for ${amtText(tx.TakerPays, native)}`; }
  else if (type.startsWith('AMM')) { kind = 'pool'; title = type.replace('AMM', 'Pool ').replace('Create', 'created').replace('Deposit', 'deposit').replace('Withdraw', 'withdraw'); sub = changes.map(line).join(' · '); }
  else if (type === 'TrustSet') { kind = 'trust'; title = 'Trustline'; sub = tx.LimitAmount ? `${niceCur(tx.LimitAmount.currency, native)} · limit ${fmt(Number(tx.LimitAmount.value), 0)}` : ''; }
  else if (type === 'OfferCancel') { kind = 'other'; title = 'Offer cancelled'; }
  else sub = changes.map(line).join(' · ');
  return { hash, type, kind, title, sub, result, ok: result === 'tesSUCCESS', ts, ledger: tx.ledger_index ?? x.ledger_index ?? null, changes, fee: Number(tx.Fee || 0) / 1e6, tx, meta, validated: x.validated !== false, };
}

const icon = (k: Row['kind']) => k === 'in' ? <ArrowDownLeft className="w-4 h-4 text-emerald-400" /> : k === 'out' ? <ArrowUpRight className="w-4 h-4 text-rose-400" /> : k === 'swap' ? <ArrowLeftRight className="w-4 h-4 text-primary" /> : k === 'pool' ? <Layers className="w-4 h-4 text-sky-400" /> : k === 'trust' ? <KeyRound className="w-4 h-4 text-amber-400" /> : <Circle className="w-4 h-4 text-zinc-500" />;

const ActivityLog: React.FC<{ address: string }> = ({ address }) => {
  const { cfg, stats, request } = useChain();
  const me = useMemo(() => { try { return toClassic(address); } catch { return address; } }, [address]);
  const [rows, setRows] = useState<Row[]>([]);
  const [marker, setMarker] = useState<any>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'offline' | 'empty'>('idle');
  const [filter, setFilter] = useState('all');
  const [sel, setSel] = useState<Row | null>(null);
  const [raw, setRaw] = useState(false);

  const load = useCallback(async (more = false) => {
    if (stats.status !== 'online') { setState('offline'); return; }
    setState('loading');
    try {
      const r = await request('account_tx', { account: address, limit: 25, ledger_index_min: -1, ledger_index_max: -1, forward: false, ...(more && marker ? { marker } : {}) });
      const parsed = (r?.transactions || []).map((x: any) => parse(x, me, cfg.native)).filter(Boolean) as Row[];
      setRows((old) => (more ? [...old, ...parsed] : parsed)); setMarker(r?.marker || null);
      setState(parsed.length || more ? 'ok' : 'empty');
    } catch (e: any) { setRows([]); setState(/actNotFound|not found/i.test(String(e?.message)) ? 'empty' : 'offline'); }
  }, [address, me, stats.status, request, cfg.native, marker]);
  useEffect(() => { setRows([]); setMarker(null); load(false); /* eslint-disable-next-line */ }, [address, stats.status]);

  const shown = rows.filter((r) => filter === 'all' || (filter === 'in' && r.kind === 'in') || (filter === 'out' && r.kind === 'out') || (filter === 'swap' && r.kind === 'swap') || (filter === 'pool' && r.kind === 'pool'));
  const copy = (t: string) => navigator.clipboard?.writeText(t).catch(() => {});
  const kv = (k: string, v: React.ReactNode, mono = true) => (<div className="flex justify-between gap-4 py-2 border-b border-white/[0.05] last:border-0 text-sm"><span className="text-zinc-500 shrink-0">{k}</span><span className={`text-zinc-200 text-right break-all ${mono ? '' : ''}`} style={mono ? MONO : undefined}>{v}</span></div>);

  return (
    <Panel title="Wallet activity" icon={<History className="w-4 h-4 text-primary" />} meta={state === 'loading' ? 'Loading' : state === 'offline' ? 'Node offline' : `${rows.length} loaded`}>
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <div className="flex-1 min-w-[260px]"><Seg options={[{ id: 'all', label: 'All' }, { id: 'in', label: 'In' }, { id: 'out', label: 'Out' }, { id: 'swap', label: 'Swaps' }, { id: 'pool', label: 'Pools' }]} value={filter} onChange={setFilter} /></div>
        <button onClick={() => { setMarker(null); load(false); }} className="btn-ghost px-3 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><RefreshCw className={`w-4 h-4 ${state === 'loading' ? 'animate-spin' : ''}`} /> Refresh</button>
      </div>
      {state === 'offline' && <p className="text-sm text-zinc-500 text-center py-6">The {cfg.short} node is offline, so live activity can’t load.</p>}
      {state === 'empty' && <p className="text-sm text-zinc-500 text-center py-6">No transactions yet. A new account appears here after its first deposit.</p>}
      <div className="space-y-1.5">
        {shown.map((r) => (
          <button key={r.hash} onClick={() => { setSel(r); setRaw(false); }} className="w-full text-left flex items-center gap-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] px-3 py-2.5 transition">
            <div className="w-8 h-8 rounded-lg bg-white/[0.04] grid place-items-center shrink-0">{icon(r.kind)}</div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2"><span className="text-sm font-bold text-white">{r.title}</span>{!r.ok && <span className="text-[10px] font-bold text-rose-400 border border-rose-500/30 rounded px-1.5">{r.result}</span>}</div>
              <div className="text-xs text-zinc-400 truncate" style={MONO}>{r.sub || r.type}</div>
            </div>
            <div className="text-right shrink-0"><div className="text-[11px] text-zinc-500">{r.ts ? new Date(r.ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}</div><div className="text-[10px] text-zinc-600" style={MONO}>{r.hash.slice(0, 8)}…</div></div>
          </button>))}
      </div>
      {marker && state !== 'loading' && <button onClick={() => load(true)} className="btn-ghost w-full mt-3 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2"><ChevronDown className="w-4 h-4" /> Load older</button>}

      {sel && (
        <Modal title={sel.title} sub={`${sel.type} · ${sel.result}`} onClose={() => setSel(null)}>
          <div className="mt-2">
            {kv('Result', <span className={sel.ok ? 'text-emerald-400' : 'text-rose-400'}>{sel.result}{sel.validated ? ' · validated' : ''}</span>)}
            {kv('Hash', <span className="inline-flex items-center gap-1.5">{sel.hash.slice(0, 14)}…{sel.hash.slice(-6)}<button onClick={() => copy(sel.hash)} className="text-zinc-500 hover:text-white"><Copy className="w-3.5 h-3.5" /></button></span>)}
            {kv('Ledger', sel.ledger ?? sel.meta?.ledger_index ?? '—')}
            {kv('Time', sel.ts ? new Date(sel.ts).toLocaleString() : '—')}
            {kv('From', sel.tx.Account ? <span title={sel.tx.Account}>{short(sel.tx.Account)}{toClassic(sel.tx.Account) === me ? ' (you)' : ''}</span> : '—')}
            {sel.tx.Destination && kv('To', <span title={sel.tx.Destination}>{short(sel.tx.Destination)}{toClassic(sel.tx.Destination) === me ? ' (you)' : ''}</span>)}
            {sel.tx.Amount != null && kv(sel.type === 'Payment' ? 'Amount' : 'Amount', amtText(sel.tx.Amount, cfg.native))}
            {sel.meta?.delivered_amount != null && kv('Delivered', amtText(sel.meta.delivered_amount, cfg.native))}
            {sel.tx.SendMax != null && kv('Send max', amtText(sel.tx.SendMax, cfg.native))}
            {sel.tx.TakerGets != null && kv('Offer pays (TakerGets)', amtText(sel.tx.TakerGets, cfg.native))}
            {sel.tx.TakerPays != null && kv('Offer gets (TakerPays)', amtText(sel.tx.TakerPays, cfg.native))}
            {sel.tx.Amount2 != null && kv('Amount 2', amtText(sel.tx.Amount2, cfg.native))}
            {sel.tx.LPTokenOut && kv('LP tokens received', amtText(sel.tx.LPTokenOut, cfg.native))}
            {sel.tx.LPTokenIn && kv('LP tokens burned', amtText(sel.tx.LPTokenIn, cfg.native))}
            {sel.tx.LimitAmount && kv('Trust limit', amtText(sel.tx.LimitAmount, cfg.native))}
            {kv('Network fee', `${fmt(sel.fee, 6)} ${cfg.native}`)}
            {kv('Sequence', sel.tx.Sequence ?? '—')}
            {sel.tx.Flags != null && kv('Flags', `0x${(sel.tx.Flags >>> 0).toString(16).toUpperCase()}`)}
            {sel.tx.DestinationTag != null && kv('Destination tag', sel.tx.DestinationTag)}
            <div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500 mt-4 mb-1.5">Balance changes for this wallet</div>
            {sel.changes.length ? sel.changes.map((c, i) => (<div key={i} className="flex justify-between text-sm py-1.5 border-b border-white/[0.05] last:border-0" style={MONO}><span className="text-zinc-400">{c.cur}{c.issuer ? <span className="text-zinc-600"> · {short(c.issuer)}</span> : null}</span><span className={c.delta > 0 ? 'text-emerald-400' : 'text-rose-400'}>{c.delta > 0 ? '+' : '−'}{fmt(Math.abs(c.delta), 8)}</span></div>)) : <p className="text-xs text-zinc-600">No balance change for this wallet.</p>}
            {(sel.tx.Memos || []).length > 0 && (<><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500 mt-4 mb-1.5">Memos</div>{sel.tx.Memos.map((m: any, i: number) => (<div key={i} className="text-xs text-zinc-300 rounded-lg bg-white/[0.03] px-3 py-2 mb-1 break-all">{hexText(m.Memo?.MemoData) || hexText(m.Memo?.MemoType)}</div>))}</>)}
            <div className="flex flex-wrap gap-2 mt-4">
              <a href={`${cfg.explorer}/tx/${sel.hash}`} target="_blank" rel="noreferrer" className="btn-primary px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2"><ExternalLink className="w-4 h-4" /> View on {cfg.explorerLabel}</a>
              <button onClick={() => setRaw(!raw)} className="btn-ghost px-4 py-2.5 rounded-xl text-sm font-bold">{raw ? 'Hide' : 'Show'} raw JSON</button>
            </div>
            {raw && <pre className="mt-3 max-h-72 overflow-auto rounded-xl bg-black/40 border border-white/[0.06] p-3 text-[11px] text-zinc-300 whitespace-pre-wrap break-all" style={MONO}>{JSON.stringify({ tx: sel.tx, meta: sel.meta }, null, 2)}</pre>}
          </div>
        </Modal>
      )}
    </Panel>
  );
};
export default ActivityLog;
