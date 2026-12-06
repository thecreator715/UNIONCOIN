import React, { useState } from 'react';
import { Check, Copy, X, Infinity as InfinityIcon } from 'lucide-react';
import { useChain, NodeStatus } from '../chain/ChainContext';
import { NetworkId } from '../chain/config';

export const Logo: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <div
    className="rounded-2xl flex items-center justify-center border border-white/20 shrink-0"
    style={{ width: size, height: size, background: 'var(--primary-gradient)', boxShadow: '0 0 24px var(--primary-glow)' }}
  >
    <InfinityIcon className="text-white" style={{ width: size * 0.56, height: size * 0.56 }} strokeWidth={2.5} />
  </div>
);

export const StatusDot: React.FC<{ state: NodeStatus | string }> = ({ state }) => {
  const ok = state === 'online';
  const bad = state === 'offline';
  return (
    <span className="relative inline-flex w-2.5 h-2.5">
      {ok && <span className="absolute inset-0 rounded-full bg-emerald-400/60 animate-ping" />}
      <span className={`relative w-2.5 h-2.5 rounded-full ${ok ? 'bg-emerald-400' : bad ? 'bg-red-500' : 'bg-amber-400 animate-pulse'}`} />
    </span>
  );
};

export const NetworkToggle: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { network, setNetwork } = useChain();
  return (
    <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/[0.08]" role="group" aria-label="Network">
      {(['XRPL', 'LUMA'] as NetworkId[]).map((n) => (
        <button
          key={n}
          onClick={() => setNetwork(n)}
          className={`${compact ? 'px-3 h-8 text-[11px]' : 'px-4 h-8 text-xs'} rounded-full font-extrabold tracking-wider cursor-pointer transition-all ${
            network === n ? 'text-white shadow-lg' : 'text-zinc-400 hover:text-white'
          }`}
          style={network === n ? { background: 'var(--primary-gradient)', boxShadow: '0 6px 20px -8px var(--primary-glow)' } : undefined}
        >
          {n}
        </button>
      ))}
    </div>
  );
};

export const PageHeader: React.FC<{
  eyebrow?: React.ReactNode; title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, actions }) => (
  <div className="space-y-4 rise">
    {eyebrow && (
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-[10px] font-extrabold tracking-[0.2em] uppercase text-primary">
        {eyebrow}
      </div>
    )}
    <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.05]">{title}</h1>
    {subtitle && <p className="text-zinc-400 text-base md:text-lg max-w-2xl leading-relaxed">{subtitle}</p>}
    {actions && <div className="flex flex-wrap gap-3 pt-1">{actions}</div>}
  </div>
);

export const SectionTitle: React.FC<{ kicker?: string; title: React.ReactNode; icon?: React.ReactNode; right?: React.ReactNode }> = ({ kicker, title, icon, right }) => (
  <div className="flex items-end justify-between gap-4 mb-5">
    <div>
      {kicker && <div className="text-[10px] font-extrabold uppercase tracking-[0.24em] text-primary mb-1.5 flex items-center gap-2">{icon}{kicker}</div>}
      <h2 className="text-2xl font-extrabold text-white tracking-tight">{title}</h2>
    </div>
    {right}
  </div>
);

export const StatCard: React.FC<{ label: string; value: React.ReactNode; hint?: string; icon?: React.ReactNode }> = ({ label, value, hint, icon }) => (
  <div className="surface hairline surface-hover p-5">
    <div className="flex items-center justify-between mb-4 text-primary/80">
      {icon}
      <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-zinc-500">{label}</span>
    </div>
    <div className="text-2xl font-extrabold text-white tracking-tight num truncate">{value}</div>
    {hint && <div className="text-[12px] text-zinc-500 mt-1">{hint}</div>}
  </div>
);

export const KV: React.FC<{ k: string; v: React.ReactNode }> = ({ k, v }) => (
  <div className="flex items-start justify-between gap-6 py-3 border-b border-white/[0.06] last:border-0">
    <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-zinc-500 shrink-0">{k}</span>
    <span className="text-sm text-zinc-200 text-right break-all num">{v}</span>
  </div>
);

export const CopyField: React.FC<{ label?: string; value: string }> = ({ label, value }) => {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); } catch {
      const t = document.createElement('textarea'); t.value = value; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove();
    }
    setDone(true); setTimeout(() => setDone(false), 1600);
  };
  return (
    <div data-keep-chain>
      {label && <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-zinc-500 mb-1.5">{label}</div>}
      <button onClick={copy} className="w-full flex items-center justify-between gap-3 text-left mono text-[12px] bg-black/50 border border-white/10 hover:border-primary/40 rounded-xl px-4 py-3 text-zinc-200 cursor-pointer transition-colors" title="Copy">
        <span className="break-all">{value}</span>
        {done ? <Check size={15} className="text-emerald-400 shrink-0" /> : <Copy size={15} className="text-zinc-500 shrink-0" />}
      </button>
    </div>
  );
};

export const fmtUptime = (s: number | null) => {
  if (s == null) return '—';
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
};
export const fmtBig = (t: number | null, d = 2) =>
  t == null ? '—' : t >= 1e9 ? `${(t / 1e9).toFixed(2)}B` : t >= 1e6 ? `${(t / 1e6).toFixed(2)}M` : t >= 1e4 ? `${(t / 1e3).toFixed(1)}K` : t.toLocaleString(undefined, { maximumFractionDigits: d });
export const fmtPrice = (t: number | null) => (t == null ? '—' : t < 1e-4 ? t.toExponential(2) : t < 1 ? t.toFixed(6) : t.toFixed(4));

/** LOCKSAFE-style glass panel with gradient hairline, title row and flexible body. */
export const Panel: React.FC<{ title: string; meta?: React.ReactNode; icon?: React.ReactNode; className?: string; fill?: boolean; children: React.ReactNode }> =
  ({ title, meta, icon, className = '', fill, children }) => (
    <section className={`surface hairline relative overflow-hidden flex flex-col min-h-0 ${className}`}>
      <div className="absolute left-5 right-5 top-0 h-px" style={{ background: 'linear-gradient(90deg,transparent,rgb(var(--primary-rgb)/.7),rgb(var(--accent-rgb)/.6),transparent)' }} />
      <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 shrink-0">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-white tracking-tight">{icon}{title}</h3>
        {meta && <span className="text-[10px] tracking-[0.16em] uppercase text-zinc-500 font-bold truncate">{meta}</span>}
      </header>
      <div className={`flex-1 min-h-0 px-5 pb-5 ${fill ? 'flex flex-col' : ''}`}>{children}</div>
    </section>
  );

export const MONO: React.CSSProperties = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" };
export const inputCls = 'w-full rounded-xl bg-white/[0.04] border border-white/10 px-3.5 py-3 text-sm font-semibold text-white outline-none focus:border-primary placeholder:text-zinc-600';
export const labelCls = 'block text-[10px] font-extrabold uppercase tracking-[0.16em] text-zinc-500 mb-1.5';

/** Full-width page hero in the Overview style. */
export const Hero: React.FC<{ eyebrow: React.ReactNode; title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; right?: React.ReactNode }> =
  ({ eyebrow, title, subtitle, actions, right }) => (
    <section className="hero-panel rounded-[1.75rem] p-6 lg:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden">
      <div className="space-y-3 min-w-0">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-[10px] font-extrabold tracking-[0.2em] uppercase text-primary">{eyebrow}</div>
        <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.05] text-white">{title}</h1>
        {subtitle && <p className="text-sm lg:text-base text-zinc-400 max-w-2xl leading-snug">{subtitle}</p>}
        {actions && <div className="flex flex-wrap gap-2 pt-1">{actions}</div>}
      </div>
      {right && <div className="hidden md:flex items-center gap-4 shrink-0">{right}</div>}
    </section>
  );

export const Seg: React.FC<{ options: { id: string; label: React.ReactNode }[]; value: string; onChange: (id: string) => void; className?: string }> = ({ options, value, onChange, className = '' }) => (
  <div className={`grid gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.07] ${className}`} style={{ gridTemplateColumns: `repeat(${options.length},minmax(0,1fr))` }}>
    {options.map((o) => (
      <button key={o.id} type="button" onClick={() => onChange(o.id)}
        className={`py-2 px-2 rounded-lg text-sm font-bold transition-all truncate ${value === o.id ? 'text-white' : 'text-zinc-400 hover:text-white'}`}
        style={value === o.id ? { background: 'var(--primary-gradient)' } : undefined}>{o.label}</button>
    ))}
  </div>
);

export const Modal: React.FC<{ title: string; sub?: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ title, sub, onClose, children, wide }) => (
  <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl overflow-y-auto">
    <div className={`surface hairline relative w-full ${wide ? 'max-w-3xl' : 'max-w-md'} p-6 bg-[#07080f] my-auto`}>
      <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-lg text-zinc-400 hover:text-white" aria-label="Close"><X size={18} /></button>
      <h3 className="text-2xl font-extrabold text-white tracking-tight">{title}</h3>
      {sub && <p className="text-xs text-zinc-500 mb-4">{sub}</p>}
      {children}
    </div>
  </div>
);
