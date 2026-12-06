import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Target, Zap, ExternalLink, RefreshCw, Users, Coins, Trophy } from 'lucide-react';
import { useChain } from '../chain/ChainContext';
import { Hero, Panel, StatCard, MONO } from '../components/ui';
import { toClassic } from '../chain/tx';
import { sendNative, activeWallet } from '../services/autopay';

export interface Goal { id: string; emoji: string; title: string; detail: string; target: number }
export const GOALS: Goal[] = [
  { id: 'lion', emoji: '🦁', title: 'Adopt a Lion', detail: 'Save endangered species — adoption certificate for a LION through WWF.', target: 50 },
  { id: 'tiger', emoji: '🐯', title: 'Adopt a Tiger', detail: 'Save endangered species — adoption certificate for a TIGER through WWF.', target: 50 },
  { id: 'penguin', emoji: '🐧', title: 'Adopt a Penguin', detail: 'Save endangered species — adoption certificate for a PENGUIN through WWF.', target: 50 },
  { id: 'eagle', emoji: '🦅', title: 'Adopt a Bald Eagle', detail: 'Save endangered species — adoption certificate for a BALD EAGLE through WWF.', target: 50 },
  { id: 'canes', emoji: '🦯', title: 'Walking Sticks for the Blind', detail: 'Order multiple walking sticks for blind persons to donate to a hospital.', target: 250 },
  { id: 'bibles', emoji: '📖', title: 'Bibles for Children’s Bible Study', detail: 'Order multiple Bibles for children’s Bible study classes.', target: 150 },
];
export const GOAL_MEMO_TYPE = 'union-goal';
const hexToStr = (h: string) => { try { return decodeURIComponent(h.replace(/(..)/g, '%$1')); } catch { return ''; } };
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });
interface Gift { goal: string; amount: number; from: string; hash: string; t: number }

const Goals: React.FC = () => {
  const { cfg, request, stats } = useChain();
  const native = cfg.native;
  const net = cfg.name.includes('LUMA') ? 'LUMA' : 'XRPL';
  const treasury = cfg.donationAddress;
  const [gifts, setGifts] = useState<Gift[] | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [amts, setAmts] = useState<Record<string, number>>({});
  const wallet = activeWallet(net);

  const load = useCallback(async () => {
    try {
      const out: Gift[] = []; let marker: any;
      for (let i = 0; i < 6; i++) {
        const r = await request('account_tx', { account: toClassic(treasury), limit: 200, ...(marker ? { marker } : {}) });
        for (const x of r?.transactions || []) {
          const tx = x.tx_json || x.tx || {}; const meta = x.meta || {};
          if (tx.TransactionType !== 'Payment' || meta.TransactionResult !== 'tesSUCCESS' || tx.Destination !== toClassic(treasury)) continue;
          const mm = (tx.Memos || []).map((m: any) => m.Memo || {}).find((m: any) => hexToStr(m.MemoType || '') === GOAL_MEMO_TYPE);
          if (!mm) continue;
          const d = meta.delivered_amount ?? tx.Amount; if (typeof d !== 'string') continue;
          out.push({ goal: hexToStr(mm.MemoData || ''), amount: Number(d) / 1e6, from: tx.Account, hash: x.hash || tx.hash, t: ((tx.date ?? x.date ?? 0) + 946684800) * 1000 });
        }
        marker = r?.marker; if (!marker) break;
      }
      setGifts(out); setErr('');
    } catch (e: any) { setErr(String(e.message || e)); }
  }, [request, treasury]);
  useEffect(() => { if (stats.status !== 'offline') load(); const t = setInterval(load, 45000); return () => clearInterval(t); }, [load, stats.status]);

  const by = useMemo(() => {
    const m: Record<string, { raised: number; donors: Set<string>; n: number; last?: Gift }> = {};
    for (const g of gifts || []) { const e = (m[g.goal] ||= { raised: 0, donors: new Set(), n: 0 }); e.raised += g.amount; e.donors.add(g.from); e.n++; e.last ||= g; }
    return m;
  }, [gifts]);
  const totalTarget = GOALS.reduce((a, g) => a + g.target, 0);
  const totalRaised = GOALS.reduce((a, g) => a + Math.min(by[g.id]?.raised || 0, g.target), 0);
  const funded = GOALS.filter((g) => (by[g.id]?.raised || 0) >= g.target).length;
  const donors = new Set((gifts || []).map((g) => g.from)).size;

  const give = async (g: Goal) => {
    const amt = amts[g.id] ?? g.target; setBusy(g.id); setMsg(null);
    try { const r = await sendNative(request, net, treasury, amt, { type: GOAL_MEMO_TYPE, data: g.id }); setMsg({ ok: true, text: `Sent ${fmt(amt)} ${native} to “${g.title}”. Tx ${r.hash.slice(0, 10)}…` }); load(); }
    catch (e: any) { setMsg({ ok: false, text: String(e.message || e) }); }
    setBusy(null);
  };

  return (
    <div className="space-y-4">
      <Hero eyebrow={<><Target className="w-3 h-3" /> Tracked on-chain by memo</>} title={<>Giving <span className="gradient-text">Goals</span></>}
        subtitle={`Every gift is a ${native} payment to the foundation wallet carrying a goal memo, so progress is read straight from the ledger.`}
        right={<div className="w-20 h-20 rounded-3xl bg-brand grid place-items-center text-white" style={{ boxShadow: '0 0 40px -8px var(--primary-glow)' }}><Trophy className="w-9 h-9" /></div>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total goal" value={`${fmt(totalTarget)} ${native}`} hint={`${GOALS.length} goals`} icon={<Target className="w-4 h-4" />} />
        <StatCard label="Collected" value={gifts ? `${fmt(totalRaised)} ${native}` : '…'} hint={gifts ? `${Math.round((totalRaised / totalTarget) * 100)}% overall` : 'reading ledger'} icon={<Coins className="w-4 h-4" />} />
        <StatCard label="Goals funded" value={gifts ? `${funded} / ${GOALS.length}` : '…'} icon={<Trophy className="w-4 h-4" />} />
        <StatCard label="Donors" value={gifts ? donors : '…'} hint={`${gifts?.length ?? 0} gifts`} icon={<Users className="w-4 h-4" />} />
      </div>
      {err && <p className="text-xs text-amber-400">Couldn’t read the ledger: {err}</p>}
      {msg && <p className={`text-xs ${msg.ok ? 'text-emerald-400' : 'text-amber-400'}`}>{msg.text}</p>}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {GOALS.map((g) => {
          const e = by[g.id]; const raised = e?.raised || 0; const pct = Math.min(100, (raised / g.target) * 100);
          const done = raised >= g.target; const amt = amts[g.id] ?? g.target;
          return (
            <Panel key={g.id} title={g.title} icon={<span className="text-base">{g.emoji}</span>} meta={done ? 'FUNDED' : `${Math.round(pct)}%`}>
              <p className="text-xs text-zinc-400 leading-relaxed mb-3 min-h-[2.5rem]">{g.detail}</p>
              <div className="h-3 rounded-full bg-white/[0.06] overflow-hidden mb-2"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: done ? 'linear-gradient(90deg,#10b981,#34d399)' : 'var(--primary-gradient)' }} /></div>
              <div className="flex items-end justify-between mb-3"><span className="text-white font-extrabold text-lg" style={MONO}>{gifts ? fmt(raised) : '…'} <span className="text-xs text-zinc-500 font-semibold">/ {g.target} {native}</span></span><span className="text-[11px] text-zinc-500">{e?.donors.size || 0} donors · {e?.n || 0} gifts</span></div>
              <div className="flex gap-2">
                <input type="number" min={1} value={amt} onChange={(ev) => setAmts({ ...amts, [g.id]: Number(ev.target.value) })} className="w-24 rounded-xl bg-white/[0.04] border border-white/10 px-2 text-sm text-white outline-none focus:border-primary" style={MONO} />
                <button disabled={!wallet || busy === g.id || !(amt > 0)} onClick={() => give(g)} className="btn-primary flex-1 py-2.5 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40"><Zap className="w-4 h-4" />{busy === g.id ? 'Sending…' : 'Give from wallet'}</button>
              </div>
              {e?.last && <a href={`${cfg.explorer}/tx/${e.last.hash}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11px] text-primary">Latest gift {fmt(e.last.amount)} {native} <ExternalLink className="w-3 h-3" /></a>}
            </Panel>
          );
        })}
      </div>
      <Panel title="Give from any wallet" icon={<RefreshCw className="w-4 h-4 text-primary" />} meta="memo tracking">
        <p className="text-xs text-zinc-400 leading-relaxed">Sending from another wallet? Pay the foundation address with a memo of type <b className="text-white" style={MONO}>{GOAL_MEMO_TYPE}</b> and data equal to the goal id (<span style={MONO}>{GOALS.map((g) => g.id).join(', ')}</span>). Gifts without it still reach the treasury but aren’t counted toward a goal.{!wallet && <span className="text-amber-400"> No saved {net} wallet here — add one on the Wallet page to give in one tap.</span>}</p>
        <p className="text-[11px] text-zinc-500 mt-2 break-all" style={MONO}>{treasury}</p>
      </Panel>
    </div>
  );
};
export default Goals;
