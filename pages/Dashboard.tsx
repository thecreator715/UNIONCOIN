import React, { useEffect, useMemo, useState } from 'react';
import {
  Zap, ShieldCheck, ChevronRight, Send, Infinity as InfinityIcon, DollarSign, CheckCircle2, ExternalLink,
  Download, Share2, Copy, X, RefreshCcw, ArrowUpRight, Heart, Layers, Award, Gauge, Coins, TrendingUp,
} from 'lucide-react';
import { UserStats, Donation, CharityEvent } from '../types';
import { useChain } from '../chain/ChainContext';
import { useUnionMarket } from '../chain/useUnionMarket';
import { StatusDot, CopyField, fmtBig, fmtPrice } from '../components/ui';
import { getMotivationalMessage } from '../services/geminiService';

interface DashboardProps {
  stats: UserStats;
  donations: Donation[];
  onDonate: (donation: Donation) => void;
  events: CharityEvent[];
  onGoToEvent: (id: string) => void;
  onGoToRecurring: () => void;
}

const PAYPAL_EMAIL = 'divercityrecords@gmail.com';
const MONO: React.CSSProperties = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" };
const usd = (n: number) => `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

/* ---------- small building blocks ---------- */
const Panel: React.FC<{ title: string; meta?: React.ReactNode; icon?: React.ReactNode; className?: string; children: React.ReactNode; flush?: boolean }> =
  ({ title, meta, icon, className = '', children, flush }) => (
    <section className={`surface hairline relative overflow-hidden flex flex-col min-h-0 ${className}`}>
      <div className="absolute left-5 right-5 top-0 h-px" style={{ background: 'linear-gradient(90deg,transparent,rgb(var(--primary-rgb)/.7),rgb(var(--accent-rgb)/.6),transparent)' }} />
      <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 shrink-0">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-white tracking-tight">{icon}{title}</h3>
        {meta && <span className="text-[10px] tracking-[0.16em] uppercase text-zinc-500 font-bold truncate">{meta}</span>}
      </header>
      <div className={`flex-1 min-h-0 ${flush ? '' : 'px-5 pb-5'}`}>{children}</div>
    </section>
  );

const Kpi: React.FC<{ label: string; value: React.ReactNode; hint?: string; icon: React.ReactNode }> = ({ label, value, hint, icon }) => (
  <div className="surface hairline relative overflow-hidden px-4 py-3 min-w-0">
    <div className="absolute left-3 right-3 top-0 h-px" style={{ background: 'linear-gradient(90deg,transparent,rgb(var(--primary-rgb)/.6),transparent)' }} />
    <div className="flex items-center justify-between text-zinc-500">
      <span className="text-[10px] tracking-[0.14em] uppercase font-bold truncate">{label}</span>
      <span className="text-primary shrink-0">{icon}</span>
    </div>
    <div className="text-lg font-semibold text-white mt-1 truncate" style={MONO}>{value}</div>
    {hint && <div className="text-[10px] text-zinc-500 truncate">{hint}</div>}
  </div>
);

const Ring: React.FC<{ pct: number; level: number }> = ({ pct, level }) => (
  <div className="relative w-[132px] h-[132px] shrink-0 rounded-full grid place-items-center"
    style={{ background: `conic-gradient(from 0deg, var(--accent-color), var(--primary-color) ${Math.max(pct, 0.5)}%, rgba(255,255,255,.09) 0)`, boxShadow: '0 0 40px -8px var(--primary-glow)' }}>
    <div className="w-[104px] h-[104px] rounded-full bg-[#07080f] grid place-items-center text-center">
      <div>
        <div className="text-2xl font-extrabold text-white leading-none" style={MONO}>{pct}%</div>
        <div className="text-[10px] tracking-[0.18em] uppercase text-zinc-500 mt-1">Level {level}</div>
      </div>
    </div>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ stats, donations, onDonate, events, onGoToEvent, onGoToRecurring }) => {
  const { cfg, stats: chain, isLuma } = useChain();
  const market = useUnionMarket();
  const native = cfg.native;
  const WALLET_ADDRESS = cfg.donationAddress;

  const [motivation, setMotivation] = useState('Your first impact deployment is awaiting authorization.');
  const [method, setMethod] = useState<'PayPal' | 'XRP'>('PayPal');
  const [amount, setAmount] = useState(50);
  const [showWallet, setShowWallet] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    let alive = true;
    if (stats.totalUSD === 0 && stats.totalXRP === 0) { setMotivation('Your first impact deployment is awaiting authorization.'); return; }
    getMotivationalMessage('Commander', stats.totalUSD).then((m) => alive && setMotivation(m)).catch(() => {});
    return () => { alive = false; };
  }, [stats.totalUSD, stats.totalXRP]);

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2200); };

  const handleQuickDonate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!(amount > 0)) return;
    if (method === 'XRP') { setShowWallet(true); return; }
    onDonate({ id: Date.now().toString(), amount, currency: 'PayPal', charity: 'General Global Fund', date: new Date().toLocaleDateString() });
    window.open(`https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=${encodeURIComponent(PAYPAL_EMAIL)}&amount=${amount}&currency_code=USD&item_name=UnionCoin%20Quick%20Donation`, '_blank');
  };

  const copyAddress = () => {
    try { navigator.clipboard.writeText(WALLET_ADDRESS); } catch {}
    setCopied(true); setTimeout(() => setCopied(false), 2000);
    onDonate({ id: Date.now().toString(), amount, currency: 'XRP', charity: 'General Global Fund', date: new Date().toLocaleDateString() });
  };

  const share = () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent('Supporting humanitarian impact with @UnionCoin. Join the vanguard for a better world. #XRPL Union-Coin.com')}`, '_blank');

  const exportData = () => {
    const text = `UnionCoin Hero Snapshot - ${new Date().toLocaleString()}\nImpact Capital: $${stats.totalUSD}\nGlobal Deployments: ${stats.totalXRP} ${native}\nHero Standing: ${stats.totalUnionCoin} UC\nLevel: ${stats.level} (${stats.xp}%)`;
    try { navigator.clipboard.writeText(text); flash('Impact report copied to clipboard'); } catch { flash('Copy is unavailable here'); }
  };

  /* ---------- derived, all from the user's own records ---------- */
  const count = donations.length || stats.donationsCount;
  const totalGiven = stats.totalUSD + stats.totalXRP;
  const avg = count > 0 ? totalGiven / count : 0;
  const largest = donations.reduce((m, d) => Math.max(m, d.amount), 0);

  const heat = useMemo(() => {
    const days = 7 * 15;
    const byDay = new Map<string, number>();
    donations.forEach((d) => { const t = new Date(d.date); if (!isNaN(+t)) { const k = t.toDateString(); byDay.set(k, (byDay.get(k) || 0) + 1); } });
    const end = new Date(); end.setHours(0, 0, 0, 0);
    const cells: number[] = [];
    for (let i = days - 1; i >= 0; i--) { const dt = new Date(end); dt.setDate(end.getDate() - i); cells.push(byDay.get(dt.toDateString()) || 0); }
    return cells;
  }, [donations]);

  const split = useMemo(() => {
    const t: Record<string, number> = {};
    donations.forEach((d) => { t[d.currency] = (t[d.currency] || 0) + d.amount; });
    const sum = Object.values(t).reduce((a, b) => a + b, 0);
    const colors: Record<string, string> = { PayPal: 'var(--primary-color)', XRP: 'var(--accent-color)', UnionCoin: '#34d399', LOVE: '#f472b6', USDM: '#fbbf24' };
    return { sum, parts: Object.entries(t).map(([k, v]) => ({ k, v, pct: sum ? (v / sum) * 100 : 0, c: colors[k] || '#71717a' })) };
  }, [donations]);

  const R = 38, C = 2 * Math.PI * R;
  let off = 0;

  return (
    <div className="space-y-4 pb-10">
      {/* ===== Hero ===== */}
      <section className="hero-panel rounded-[1.75rem] p-6 lg:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 overflow-hidden">
        <div className="min-w-0 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-[10px] font-extrabold tracking-[0.2em] uppercase text-primary">
            <Zap className="w-3 h-3" /> Impact overview
          </div>
          <div>
            <p className="text-xs text-zinc-400">Total impact capital</p>
            <div className="text-5xl lg:text-6xl font-extrabold tracking-tight leading-none gradient-text w-fit" style={MONO}>{usd(stats.totalUSD)}</div>
            <p className="text-xs text-zinc-400 mt-2" style={MONO}>
              {fmtBig(stats.totalXRP)} {native} · {fmtBig(stats.totalUnionCoin)} UNION · {fmtBig(stats.totalLOVE)} LOVE deployed
            </p>
          </div>
          <p className="text-sm text-zinc-400 border-l-2 border-primary/60 pl-3 max-w-xl leading-snug">{motivation}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button onClick={onGoToRecurring} className="btn-primary px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><RefreshCcw className="w-4 h-4" /> Monthly pledge</button>
            <button onClick={share} className="btn-ghost px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><Share2 className="w-4 h-4" /> Share</button>
            <button onClick={exportData} className="btn-ghost px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><Download className="w-4 h-4" /> Export</button>
          </div>
        </div>
        <Ring pct={stats.xp} level={stats.level} />
      </section>

      {/* ===== Live network ===== */}
      <Panel title={isLuma ? 'LUMA Network · live' : 'XRP Ledger · live'} icon={<StatusDot state={chain.status} />} meta={chain.status === 'online' ? 'synced' : chain.status} >
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2">
          {[
            ['Ledger', chain.ledgerIndex != null ? `#${chain.ledgerIndex.toLocaleString()}` : '—'],
            ['Avg close', chain.avgCloseSeconds != null ? `${chain.avgCloseSeconds.toFixed(1)}s` : '—'],
            [`UNION / ${native}`, fmtPrice(market.priceNative)],
            ['UNION supply', fmtBig(market.circulating)],
            ['Base fee', chain.baseFee != null ? `${chain.baseFee}` : '—'],
            ['Pool TVL', market.tvlNative != null ? `${fmtBig(market.tvlNative)} ${native}` : '—'],
          ].map(([k, v]) => (
            <div key={k as string} className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2 min-w-0">
              <div className="text-[10px] tracking-[0.12em] uppercase text-zinc-500 truncate">{k}</div>
              <div className="text-sm font-semibold text-white truncate" style={MONO}>{v}</div>
            </div>
          ))}
        </div>
      </Panel>

      {/* ===== KPI strip ===== */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
        <Kpi label="Donations" value={count} icon={<Heart className="w-3.5 h-3.5" />} hint="all time" />
        <Kpi label="Avg gift" value={usd(Math.floor(avg))} icon={<Gauge className="w-3.5 h-3.5" />} hint="per donation" />
        <Kpi label="Largest" value={usd(largest)} icon={<TrendingUp className="w-3.5 h-3.5" />} hint="single gift" />
        <Kpi label="USD given" value={usd(stats.totalUSD)} icon={<DollarSign className="w-3.5 h-3.5" />} hint="PayPal + USDM" />
        <Kpi label={`${native} given`} value={fmtBig(stats.totalXRP)} icon={<Zap className="w-3.5 h-3.5" />} hint="on-ledger" />
        <Kpi label="UNION earned" value={fmtBig(stats.totalUnionCoin)} icon={<InfinityIcon className="w-3.5 h-3.5" />} hint="hero standing" />
        <Kpi label="LOVE" value={fmtBig(stats.totalLOVE)} icon={<Coins className="w-3.5 h-3.5" />} hint="network sync" />
        <Kpi label="Credentials" value={stats.badges.length} icon={<Award className="w-3.5 h-3.5" />} hint={`Level ${stats.level}`} />
      </div>

      {/* ===== Quick impact ===== */}
      <Panel title="Quick impact" icon={<ShieldCheck className="w-4 h-4 text-primary" />} meta="Global fund" >
        <form onSubmit={handleQuickDonate} className="grid gap-4 lg:grid-cols-2 lg:gap-8">
          <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.07]">
            {([['XRP', native, Zap], ['PayPal', 'PayPal', Send]] as const).map(([id, label, Icon]) => (
              <button key={id} type="button" onClick={() => setMethod(id as 'XRP' | 'PayPal')}
                className={`py-2 rounded-lg text-sm font-bold inline-flex items-center justify-center gap-2 transition-all ${method === id ? 'text-white' : 'text-zinc-400 hover:text-white'}`}
                style={method === id ? { background: 'var(--primary-gradient)' } : undefined}>
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[25, 50, 100, 250].map((v) => (
              <button key={v} type="button" onClick={() => setAmount(v)}
                className={`py-2 rounded-xl text-sm font-bold border transition-all ${amount === v ? 'text-white border-primary bg-primary/15' : 'text-zinc-400 border-white/10 bg-white/[0.03] hover:text-white'}`} style={MONO}>
                ${v}
              </button>
            ))}
          </div>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
            <input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full rounded-xl bg-white/[0.04] border border-white/10 py-3 pl-9 pr-3 text-2xl font-semibold text-white outline-none focus:border-primary" style={MONO} />
          </div>
          </div>
          <div className="flex flex-col gap-3">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] divide-y divide-white/[0.06] text-xs">
            {[['Network', method === 'PayPal' ? 'PayPal' : cfg.name], ['XP earned', `+${Math.max(0, Math.floor(amount || 0))}`]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-3 py-2"><span className="text-zinc-500">{k}</span><span className="text-white font-semibold" style={MONO}>{v}</span></div>
            ))}
          </div>
          <div className="mt-auto">
            <button type="submit" className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2">
              Authorize {method === 'PayPal' ? 'payment' : 'impact'} {method === 'PayPal' && <ExternalLink className="w-4 h-4" />}
            </button>
            <p className="text-[10px] text-zinc-500 text-center mt-2">{method === 'PayPal' ? 'Opens PayPal in a new tab' : `Shows the foundation ${native} address`}</p>
          </div>
          </div>
        </form>
      </Panel>

      {/* ===== Giving activity ===== */}
      <Panel title="Giving activity" icon={<TrendingUp className="w-4 h-4 text-primary" />} meta="last 15 weeks" >
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-8">
          <div className="flex flex-col gap-4">
          <div className="grid gap-[3px] shrink-0" style={{ gridTemplateRows: 'repeat(7,13px)', gridAutoFlow: 'column', gridTemplateColumns: 'repeat(15,1fr)' }}>
            {heat.map((n, i) => (
              <i key={i} className="h-[13px] rounded-[3px] block"
                style={{ background: n === 0 ? 'rgba(255,255,255,.05)' : `rgb(var(--primary-rgb) / ${Math.min(0.35 + n * 0.25, 1)})` }} />
            ))}
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <svg viewBox="0 0 100 100" className="w-[78px] h-[78px] shrink-0 -rotate-90">
              <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="14" />
              {split.parts.map((p) => { const len = (p.pct / 100) * C; const el = <circle key={p.k} cx="50" cy="50" r={R} fill="none" stroke={p.c} strokeWidth="14" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} />; off += len; return el; })}
            </svg>
            <div className="min-w-0 flex-1 text-xs space-y-1">
              {split.parts.length === 0 && <p className="text-zinc-500">No gifts yet — your split appears here.</p>}
              {split.parts.map((p) => (
                <div key={p.k} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-zinc-300 truncate"><em className="w-2 h-2 rounded-full not-italic inline-block" style={{ background: p.c }} />{p.k === 'XRP' ? native : p.k}</span>
                  <span className="text-zinc-400" style={MONO}>{p.pct.toFixed(0)}%</span>
                </div>
              ))}
            </div>
          </div>
          </div>
          <div className="min-h-[90px] max-h-[320px] overflow-y-auto custom-scrollbar space-y-1.5 border-t border-white/[0.06] pt-3 lg:border-t-0 lg:pt-0">
            {donations.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-4">Operational silence — authorize your first deployment.</p>
            ) : donations.map((d) => (
              <div key={d.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/[0.05] px-3 py-2">
                <span className="w-7 h-7 rounded-lg grid place-items-center bg-emerald-500/10 text-emerald-400 shrink-0"><CheckCircle2 className="w-4 h-4" /></span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-emerald-400" style={MONO}>+{d.amount} <span className="text-[10px] text-zinc-500">{d.currency === 'XRP' ? native : d.currency}</span></div>
                  <div className="text-[10px] text-zinc-500 truncate">{d.charity} · {d.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      {/* ===== Mission control ===== */}
      <Panel title="Mission control" icon={<Layers className="w-4 h-4 text-primary" />} meta={`${events.length} live`} >
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-8">
          <div className="flex flex-col gap-3">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3 shrink-0">
            <div className="flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-zinc-500 font-bold">
              <span>Next · Level {stats.level + 1}</span><span style={MONO} className="text-white">{stats.xp}/100</span>
            </div>
            <div className="h-2 rounded-full bg-white/[0.07] mt-2 overflow-hidden">
              <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${stats.xp}%`, background: 'var(--primary-gradient)', boxShadow: '0 0 14px var(--primary-glow)' }} />
            </div>
            <p className="text-xs text-zinc-400 mt-2">Elite Commander phase — every $1 given adds 1 XP.</p>
          </div>
          <button onClick={onGoToRecurring} className="surface surface-hover rounded-2xl p-3 flex items-center justify-between gap-3 text-left shrink-0">
            <span className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-brand grid place-items-center text-white shrink-0"><RefreshCcw className="w-4 h-4" /></span>
              <span className="min-w-0"><span className="block text-sm font-bold text-white">Monthly donations</span><span className="block text-[10px] text-zinc-500">Set up and manage pledges</span></span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-zinc-400" />
          </button>
          <div className="shrink-0" data-keep-chain><CopyField label={`Foundation ${native} address`} value={WALLET_ADDRESS} /></div>
          </div>
          <div className="min-h-[80px] max-h-[320px] overflow-y-auto custom-scrollbar space-y-1.5">
            {events.length === 0 && <p className="text-xs text-zinc-500 text-center py-4">No active deployments yet.</p>}
            {events.map((ev) => (
              <button key={ev.id} onClick={() => onGoToEvent(ev.id)} className="w-full flex items-center gap-3 rounded-xl bg-white/[0.03] hover:bg-primary/10 border border-white/[0.05] hover:border-primary/30 px-3 py-2 text-left transition-all">
                <span className="w-8 h-8 rounded-lg bg-primary/15 grid place-items-center text-primary shrink-0"><InfinityIcon className="w-4 h-4" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-white truncate">{ev.title}</span><span className="block text-[10px] text-zinc-500 truncate">{ev.location}</span></span>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </button>
            ))}
          </div>
        </div>
      </Panel>

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] px-4 py-2 rounded-xl bg-white text-black text-sm font-semibold">{toast}</div>}

      {showWallet && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl">
          <div className="surface hairline relative w-full max-w-md p-6 space-y-4 bg-[#07080f]">
            <button onClick={() => setShowWallet(false)} className="absolute top-3 right-3 p-2 rounded-lg text-zinc-400 hover:text-white"><X className="w-5 h-5" /></button>
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-brand grid place-items-center mx-auto text-white"><Zap className="w-6 h-6" /></div>
              <h3 className="text-xl font-extrabold text-white">{native} deployment</h3>
              <p className="text-xs text-zinc-500">Official foundation treasury</p>
            </div>
            <div data-keep-chain className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] break-all text-primary select-all" style={MONO}>{WALLET_ADDRESS}</div>
            <button onClick={copyAddress} className={`w-full py-3 rounded-xl font-bold inline-flex items-center justify-center gap-2 ${copied ? 'bg-emerald-500 text-white' : 'btn-primary'}`}>
              {copied ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}{copied ? 'Address copied' : 'Copy address'}
            </button>
            <p className="text-[10px] text-zinc-500 text-center">Authorized deployments are logged in your giving activity instantly.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
