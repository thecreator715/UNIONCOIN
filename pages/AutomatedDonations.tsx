import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Zap, CalendarClock, Pause, Play, Trash2, ShieldCheck, Wallet, Activity, Repeat, Sun, CalendarDays, ExternalLink, CheckCircle2, AlertTriangle, Timer } from 'lucide-react';
import { useChain } from '../chain/ChainContext';
import { Hero, Panel, StatCard, StatusDot, MONO } from '../components/ui';
import { RecurringDonation } from '../types';
import { activeWallet } from '../services/autopay';
import { fetchDonations, DonationRecord } from '../services/donations';

interface Props {
  plans: RecurringDonation[];
  onAdd: (p: RecurringDonation) => void;
  onPatch: (id: string, patch: Partial<RecurringDonation>) => void;
  onRemove: (id: string) => void;
  card: React.ReactNode;
}
const DAY = 24 * 60 * 60 * 1000;
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const until = (ts?: number) => { if (!ts) return '—'; const d = ts - Date.now(); if (d <= 0) return 'due now'; const h = Math.floor(d / 3600000); return h >= 48 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${Math.floor((d % 3600000) / 60000)}m`; };

const Builder: React.FC<{ freq: 'monthly' | 'daily'; native: string; hasWallet: boolean; onStart: (f: 'monthly' | 'daily', amt: number) => void }> = ({ freq, native, hasWallet, onStart }) => {
  const presets = freq === 'daily' ? [1, 5, 10, 25] : [10, 25, 100, 250];
  const [amt, setAmt] = useState(presets[1]);
  const Icon = freq === 'daily' ? Sun : CalendarDays;
  const perYear = amt * (freq === 'daily' ? 365 : 12);
  return (
    <Panel title={freq === 'daily' ? 'Daily Impact' : 'Monthly Impact'} icon={<Icon className="w-4 h-4 text-primary" />} meta={freq === 'daily' ? 'every 24h' : 'every 30d'}>
      <div className="grid grid-cols-4 gap-2 mb-3">
        {presets.map((v) => (
          <button key={v} type="button" onClick={() => setAmt(v)} className={`py-2 rounded-xl text-sm font-bold border transition-all ${amt === v ? 'text-white border-primary bg-primary/15' : 'text-zinc-400 border-white/10 bg-white/[0.03] hover:text-white'}`} style={MONO}>{v}</button>
        ))}
      </div>
      <div className="relative mb-3">
        <input type="number" min={0.000001} step="any" value={amt} onChange={(e) => setAmt(Number(e.target.value))} className="w-full rounded-xl bg-white/[0.04] border border-white/10 py-3 pl-3 pr-16 text-2xl font-semibold text-white outline-none focus:border-primary" style={MONO} />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">{native}</span>
      </div>
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] divide-y divide-white/[0.06] text-xs mb-3">
        {[['Per payment', `${fmt(amt || 0)} ${native}`], ['Per year', `${fmt(perYear || 0)} ${native}`], ['App fee', 'None'], ['Network fee', 'Ledger only']].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between px-3 py-2"><span className="text-zinc-500">{k}</span><span className="text-white font-semibold" style={MONO}>{v}</span></div>
        ))}
      </div>
      <button disabled={!hasWallet || !(amt > 0)} onClick={() => onStart(freq, amt)} className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40">
        <Zap className="w-4 h-4" /> Start {freq} auto-pay
      </button>
      {!hasWallet && <p className="text-[11px] text-amber-400 mt-2">No saved wallet on this network. Add one on the Wallet page first.</p>}
    </Panel>
  );
};

const AutomatedDonations: React.FC<Props> = ({ plans, onAdd, onPatch, onRemove, card }) => {
  const { cfg, stats } = useChain();
  const native = cfg.native;
  const net = cfg.name.includes('LUMA') ? 'LUMA' : 'XRPL';
  const wallet = activeWallet(net);
  const mine = useMemo(() => plans.filter((p) => p.network), [plans]);
  const active = mine.filter((p) => p.active && p.autoPay);
  const [recs, setRecs] = useState<DonationRecord[] | null>(null);
  const [err, setErr] = useState('');
  const load = useCallback(() => { fetchDonations().then((r) => { setRecs(r.records.filter((x) => x.recurring)); setErr(''); }).catch((e) => setErr(String(e.message || e))); }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(t); }, []);

  const perDay = active.reduce((a, p) => a + (p.frequency === 'daily' ? p.amount : p.amount / 30), 0);
  const perMonth = perDay * 30;
  const nextTs = active.reduce<number | undefined>((m, p) => (p.nextTs && (!m || p.nextTs < m) ? p.nextTs : m), undefined);
  const paid = mine.reduce((a, p) => a + (p.totalPaid || 0), 0);
  const payments = mine.reduce((a, p) => a + (p.paidCount || 0), 0);
  const verified = (recs || []).filter((r) => r.verified).length;

  const start = (f: 'monthly' | 'daily', amt: number) => {
    const step = (f === 'daily' ? 1 : 30) * DAY;
    onAdd({ id: Math.random().toString(36).slice(2, 11), amount: amt, frequency: f, currency: 'XRP', charity: 'UnionCoin Foundation', startDate: new Date().toLocaleDateString(), nextDate: new Date().toLocaleDateString(), active: true, autoPay: true, network: net, nextTs: Date.now() - 1 });
    void step;
  };

  return (
    <div className="space-y-4">
      <Hero eyebrow={<><ShieldCheck className="w-3 h-3" /> Wallet-signed · no app fee</>}
        title={<>Automated <span className="gradient-text">Donations</span></>}
        subtitle="Recurring gifts sent straight from your connected wallet to the foundation fee wallet. Pick a custom amount, monthly or daily. Every payment is signed locally and logged on the ledger."
        right={<div className="w-20 h-20 rounded-3xl bg-brand grid place-items-center text-white" style={{ boxShadow: '0 0 40px -8px var(--primary-glow)' }}><Repeat className="w-9 h-9" /></div>} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Active plans" value={active.length} hint={`${mine.length} total`} icon={<Activity className="w-4 h-4" />} />
        <StatCard label="Commitment / month" value={`${fmt(perMonth)} ${native}`} hint={`${fmt(perDay)} ${native} / day`} icon={<CalendarClock className="w-4 h-4" />} />
        <StatCard label="Sent by auto-pay" value={`${fmt(paid)} ${native}`} hint={`${payments} payments`} icon={<Zap className="w-4 h-4" />} />
        <StatCard label="Next payment" value={until(nextTs)} hint={`${verified} verified on ledger`} icon={<Timer className="w-4 h-4" />} />
      </div>

      <Panel title="Auto-pay engine" icon={<Wallet className="w-4 h-4 text-primary" />} meta={<span className="inline-flex items-center gap-2"><StatusDot state={stats.status} />{cfg.short}</span>}>
        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          {[['From', wallet ? `${wallet.address.slice(0, 8)}…${wallet.address.slice(-6)}` : 'No wallet'], ['To (fee wallet)', `${cfg.donationAddress.slice(0, 8)}…${cfg.donationAddress.slice(-6)}`], ['Runs', 'While this app is open']].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2"><p className="text-zinc-500">{k}</p><p className="text-white font-semibold" style={MONO}>{v}</p></div>
          ))}
        </div>
        <p className="text-[11px] text-zinc-500 mt-3">Your seed never leaves this browser. Payments are signed on this device, so they only fire while the app is open; missed ones send on next open.</p>
      </Panel>

      <div className="grid lg:grid-cols-2 gap-4">
        <Builder freq="monthly" native={native} hasWallet={!!wallet} onStart={start} />
        <Builder freq="daily" native={native} hasWallet={!!wallet} onStart={start} />
      </div>

      <Panel title="Your plans" icon={<Repeat className="w-4 h-4 text-primary" />} meta={`${mine.length} plans`}>
        {mine.length === 0 ? <p className="text-sm text-zinc-500 text-center py-8">No auto-pay plans yet. Start a Monthly or Daily Impact plan above.</p> : (
          <div className="space-y-2">
            {mine.map((p) => {
              const on = p.active && p.autoPay;
              return (
                <div key={p.id} className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${on ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/[0.06] text-zinc-400'}`}>{p.frequency === 'daily' ? <Sun className="w-5 h-5" /> : <CalendarDays className="w-5 h-5" />}</span>
                      <div className="min-w-0">
                        <p className="font-bold text-white">{fmt(p.amount)} {p.network === 'LUMA' ? 'LUMA' : 'XRP'} <span className="text-zinc-500 font-medium">/ {p.frequency === 'daily' ? 'day' : 'month'}</span></p>
                        <p className="text-[11px] text-zinc-500">{on ? `next in ${until(p.nextTs)}` : 'paused'} · {p.network} · {p.paidCount || 0} sent · {fmt(p.totalPaid || 0)} total</p>
                        {p.lastError && <p className="text-[11px] text-amber-400 inline-flex items-center gap-1"><AlertTriangle className="w-3 h-3" />Paused: {p.lastError}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {p.lastHash && <a href={`${cfg.explorer}/tx/${p.lastHash}`} target="_blank" rel="noreferrer" className="btn-ghost p-2 rounded-lg" title="Last transaction"><ExternalLink className="w-4 h-4" /></a>}
                      <button onClick={() => onPatch(p.id, on ? { autoPay: false } : { autoPay: true, active: true, lastError: undefined, nextTs: Math.max(p.nextTs || 0, Date.now() + 60000) })} className="btn-ghost p-2 rounded-lg" title={on ? 'Pause' : 'Resume'}>{on ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}</button>
                      {on && <button onClick={() => onPatch(p.id, { nextTs: Date.now() - 1 })} className="btn-ghost px-3 py-2 rounded-lg text-xs font-bold">Pay now</button>}
                      <button onClick={() => onRemove(p.id)} className="btn-ghost p-2 rounded-lg text-red-400" title="Cancel plan"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <Panel title="Ledger activity" icon={<CheckCircle2 className="w-4 h-4 text-primary" />} meta={recs ? `${recs.length} recurring records` : 'loading'}>
        {err && <p className="text-xs text-amber-400">Ledger service unreachable: {err}</p>}
        {recs && recs.length === 0 && <p className="text-sm text-zinc-500 text-center py-6">Verified payments will appear here.</p>}
        <div className="space-y-1.5 max-h-72 overflow-y-auto">
          {(recs || []).slice(0, 25).map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2 text-xs">
              <span className="text-zinc-400">{new Date(r.t).toLocaleString()} · {r.net}</span>
              <span className="flex items-center gap-2"><span className="text-white font-semibold" style={MONO}>{fmt(r.amount)}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.verified ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>{r.verified ? 'verified' : r.status}</span>
                {r.hash && <a href={`${cfg.explorer}/tx/${r.hash}`} target="_blank" rel="noreferrer" className="text-primary"><ExternalLink className="w-3 h-3" /></a>}</span>
            </div>
          ))}
        </div>
      </Panel>

      <div className="pt-2">{card}</div>
    </div>
  );
};
export default AutomatedDonations;
