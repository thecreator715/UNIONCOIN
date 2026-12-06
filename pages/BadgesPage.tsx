import React from 'react';
import { BADGES, ICON_MAP } from '../constants';
import { UserStats, Theme } from '../types';
import { Lock, CheckCircle2, Award, ShieldCheck, Gauge, Layers } from 'lucide-react';
import { Hero, Panel, MONO } from '../components/ui';

const BadgesPage: React.FC<{ stats: UserStats; theme: Theme }> = ({ stats }) => {
  const unlocked = BADGES.filter((b) => stats.badges.includes(b.id) || b.unlocked).length;
  const pct = BADGES.length ? Math.round((unlocked / BADGES.length) * 100) : 0;
  return (
    <div className="space-y-4 pb-10">
      <Hero eyebrow={<><Award className="w-3 h-3" /> Elite credentials</>}
        title={<>The Hall of <span className="gradient-text">Commanders</span></>}
        subtitle="Every badge represents a verified impact event on the global ledger. Your credentials determine your weight in the UnionCoin DAO."
        right={
          <div className="relative w-[132px] h-[132px] rounded-full grid place-items-center" style={{ background: `conic-gradient(from 0deg, var(--accent-color), var(--primary-color) ${Math.max(pct, 0.5)}%, rgba(255,255,255,.09) 0)` }}>
            <div className="w-[104px] h-[104px] rounded-full bg-[#07080f] grid place-items-center text-center">
              <div><div className="text-2xl font-extrabold text-white" style={MONO}>{unlocked}/{BADGES.length}</div><div className="text-[10px] tracking-[0.18em] uppercase text-zinc-500 mt-1">Unlocked</div></div>
            </div>
          </div>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[['Unlocked', unlocked, <Award key="a" className="w-3.5 h-3.5" />], ['Locked', BADGES.length - unlocked, <Lock key="b" className="w-3.5 h-3.5" />], ['Level', stats.level, <Gauge key="c" className="w-3.5 h-3.5" />], ['Progress', `${pct}%`, <Layers key="d" className="w-3.5 h-3.5" />]].map(([k, v, i]) => (
          <div key={k as string} className="surface hairline px-4 py-3">
            <div className="flex items-center justify-between text-zinc-500"><span className="text-[10px] tracking-[0.14em] uppercase font-bold">{k}</span><span className="text-primary">{i}</span></div>
            <div className="text-lg font-semibold text-white mt-1" style={MONO}>{v}</div>
          </div>
        ))}
      </div>

      <Panel title="Credentials" icon={<ShieldCheck className="w-4 h-4 text-primary" />} meta={`${unlocked} of ${BADGES.length}`}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {BADGES.map((b) => {
            const on = stats.badges.includes(b.id) || b.unlocked;
            return (
              <div key={b.id} className={`rounded-2xl border p-4 flex gap-4 ${on ? 'border-primary/35 bg-primary/[0.06]' : 'border-white/[0.06] bg-white/[0.02]'}`}>
                <span className={`w-12 h-12 rounded-xl grid place-items-center shrink-0 ${on ? 'bg-brand text-white' : 'bg-white/[0.05] text-zinc-600'}`}>
                  {React.cloneElement(ICON_MAP[b.icon] as React.ReactElement<any>, { className: 'w-6 h-6' })}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className={`font-extrabold truncate ${on ? 'text-white' : 'text-zinc-500'}`}>{b.name}</h4>
                    {on ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <Lock className="w-4 h-4 text-zinc-600 shrink-0" />}
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed mt-1">{b.description}</p>
                  <p className={`text-[10px] font-extrabold tracking-[0.14em] uppercase mt-2 ${on ? 'text-emerald-400' : 'text-zinc-600'}`}>{on ? '+100 impact pts' : 'Locked'}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="Accelerate evolution" icon={<Gauge className="w-4 h-4 text-primary" />}>
        <p className="text-sm text-zinc-400 leading-relaxed max-w-3xl">Global ranking is determined by the summation of unlocked credentials. Commanders at higher tiers gain exclusive priority in mission deployments and treasury oversight.</p>
      </Panel>
    </div>
  );
};

export default BadgesPage;
