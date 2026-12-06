import React, { useState } from 'react';
import { Heart, Globe, Target, ShieldCheck, Users, Infinity as InfinityIcon, Zap, Eye, Rocket, Link2, HandHeart, CalendarDays, RefreshCcw, MapPin, ChevronDown, ArrowRight, Landmark, Layers, Lock, Coins } from 'lucide-react';
import { Hero, Panel, CopyField, MONO } from '../components/ui';
import { useChain } from '../chain/ChainContext';
import { CHAINS } from '../chain/config';

type Go = (p: any) => void;

const FAQ: [string, string][] = [
  ['What is UnionCoin?', 'UnionCoin is a humanitarian token on the XRP Ledger, with UNION as its matching token on the LUMA network. It exists to move aid, meals and essentials to people in need with as few middlemen as possible.'],
  ['Where does my donation go?', 'Gifts are sent straight to the foundation treasury address shown on the Charity page, and every gift is logged with its network, amount and time so it can be checked on the ledger explorer.'],
  ['Do I need a crypto wallet?', 'No. You can give by PayPal or start a monthly plan by card through Stripe. A wallet is only needed to receive UnionCoin rewards, and the Wallet page can create one for you.'],
  ['What is the difference between XRPL and LUMA here?', 'The toggle switches the whole site between the two chains: UnionCoin on XRPL, and UNION on LUMA. Both use the same XRP-Ledger-style accounts, trustlines and tools.'],
  ['How does the bridge work?', 'UnionCoin and UNION are bridged 1:1 between XRPL and LUMA. Each transfer shows an estimate first and carries a flat 1% fee that stays on the bridge.'],
  ['How do I become a Hero?', 'Open Become a Hero, fill in the two-step application and send it to Mission Control. Heroes organize local drives and deployments and earn UnionCoin rewards.'],
];

const About: React.FC<{ onNavigate?: Go }> = ({ onNavigate }) => {
  const { cfg, isLuma } = useChain();
  const [open, setOpen] = useState(0);
  const go = (p: string) => onNavigate && onNavigate(p);
  const X = CHAINS.XRPL, L = CHAINS.LUMA;

  const stats = [
    ['Mission', 'Zero hunger', <Target key="a" className="w-3.5 h-3.5" />],
    ['Networks', 'XRPL + LUMA', <Layers key="b" className="w-3.5 h-3.5" />],
    ['Bridge', '1:1 · 1% fee', <Link2 key="c" className="w-3.5 h-3.5" />],
    ['Overhead', 'Direct to treasury', <Lock key="d" className="w-3.5 h-3.5" />],
  ];
  const steps = [
    { i: <Heart />, t: 'Give', d: 'Send XRP, LUMA or PayPal, or start a monthly plan.' },
    { i: <ShieldCheck />, t: 'Record', d: `The gift is logged and visible on ${cfg.explorerLabel}.` },
    { i: <Rocket />, t: 'Deploy', d: 'Funds are routed to deployments and relief drives.' },
    { i: <Coins />, t: 'Reward', d: 'Donors earn UnionCoin, XP and credentials.' },
  ];
  const programs = [
    { id: 'charity', i: <Heart />, t: 'Charity', d: 'One-time gifts in XRP, LUMA or PayPal, straight to the foundation treasury.' },
    { id: 'recurring', i: <RefreshCcw />, t: 'Monthly donations', d: 'A steady monthly pledge: each dollar provides one essential item for a child.' },
    { id: 'events', i: <CalendarDays />, t: 'Deployments', d: 'Community missions that Heroes create, fund and run on the ground.' },
    { id: 'volunteer', i: <HandHeart />, t: 'Become a Hero', d: 'Lead local drives, earn rewards and a verified Hero status.' },
    { id: 'help-me', i: <MapPin />, t: 'Help Me', d: 'Find food, shelter and support near you.' },
    { id: 'badges', i: <ShieldCheck />, t: 'Credentials', d: 'Badges and levels that record your lifetime impact.' },
  ];
  const principles = [
    ['Radical transparency', 'Every gift and deployment is recorded on-ledger so anyone can verify it.'],
    ['Direct impact', 'No middlemen between a donor and the people being helped.'],
    ['Non-profit by design', 'Ecosystem growth is meant to fund the mission, not profit.'],
    ['Open to everyone', 'A smartphone is enough. No bank account required.'],
    ['Fast and cheap', 'Ledgers close in seconds with fees measured in fractions of a cent.'],
    ['Community-led', 'Heroes shape which missions get built next.'],
  ];

  return (
    <div data-keep-chain className="space-y-4 pb-10">
      <Hero eyebrow={<><InfinityIcon className="w-3 h-3" /> About UnionCoin</>}
        title={<>Feeding the world, <span className="gradient-text">on-chain</span></>}
        subtitle="UnionCoin is a humanitarian blockchain movement: transparent giving, instant aid and a global community of Heroes, running on the XRP Ledger and the LUMA network."
        actions={<>
          <button onClick={() => go('charity')} className="btn-primary px-5 py-2.5 rounded-xl font-extrabold text-sm inline-flex items-center gap-2">Donate now <ArrowRight className="w-4 h-4" /></button>
          <button onClick={() => go('volunteer')} className="btn-ghost px-5 py-2.5 rounded-xl font-bold text-sm">Become a Hero</button>
        </>}
        right={<div className="w-24 h-24 rounded-3xl bg-brand grid place-items-center text-white" style={{ boxShadow: '0 0 50px -8px var(--primary-glow)' }}><InfinityIcon className="w-12 h-12" /></div>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(([k, v, i]) => (
          <div key={k as string} className="surface hairline px-4 py-3">
            <div className="flex items-center justify-between text-zinc-500"><span className="text-[10px] tracking-[0.14em] uppercase font-bold">{k}</span><span className="text-primary">{i}</span></div>
            <div className="text-base font-semibold text-white mt-1" style={MONO}>{v}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Our mission" icon={<Target className="w-4 h-4 text-primary" />}>
          <p className="text-sm text-zinc-300 leading-relaxed">To end systemic hunger and deliver essentials to children and families in need by making giving instant, borderless and fully traceable.</p>
          <p className="text-sm text-zinc-400 leading-relaxed mt-3">Traditional charity loses time and money to layers of administration. UnionCoin replaces those layers with a public ledger: donors can see where a gift went, Heroes can run missions directly, and stablecoins such as RLUSD and USDM let aid move to anyone with a phone.</p>
        </Panel>
        <Panel title="Our vision" icon={<Eye className="w-4 h-4 text-primary" />}>
          <p className="text-sm text-zinc-300 leading-relaxed">A world where a donation reaches a hungry child as quickly as a text message, and where anyone can verify it.</p>
          <p className="text-sm text-zinc-400 leading-relaxed mt-3">We want UnionCoin to become the leading charitable cryptocurrency: a community-run humanitarian network spanning multiple chains, with Heroes in every city, and an impact record that is open to the public.</p>
        </Panel>
      </div>

      <Panel title="How giving works" icon={<Zap className="w-4 h-4 text-primary" />} meta="4 steps">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((s, n) => (
            <div key={s.t} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 relative">
              <span className="absolute top-3 right-4 text-3xl font-extrabold text-white/[0.06]" style={MONO}>{n + 1}</span>
              <span className="w-10 h-10 rounded-xl bg-brand grid place-items-center text-white">{React.cloneElement(s.i as React.ReactElement<any>, { className: 'w-5 h-5' })}</span>
              <h4 className="font-extrabold text-white mt-3">{s.t}</h4><p className="text-xs text-zinc-400 mt-1 leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="The charity" icon={<HandHeart className="w-4 h-4 text-primary" />} meta="Ways to take part">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {programs.map((p) => (
            <button key={p.id} onClick={() => go(p.id)} className="surface-hover text-left rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4 flex gap-3 group">
              <span className="w-10 h-10 rounded-xl bg-primary/15 text-primary grid place-items-center shrink-0">{React.cloneElement(p.i as React.ReactElement<any>, { className: 'w-5 h-5' })}</span>
              <div className="flex-1"><h4 className="font-extrabold text-white flex items-center justify-between">{p.t}<ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-primary transition-colors" /></h4><p className="text-xs text-zinc-400 mt-1 leading-relaxed">{p.d}</p></div>
            </button>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        {[{ c: X, t: 'UnionCoin on XRPL', tag: 'XRP Ledger', d: 'The established home of UnionCoin: fast settlement, tiny fees and a global network of wallets and exchanges.' },
          { c: L, t: 'UNION on LUMA', tag: 'LUMA network', d: 'UNION on LUMA, an XRPL-protocol chain with ledgers closing every few seconds and minimal fees, bridged 1:1 to XRPL.' }].map(({ c, t, tag, d }) => (
          <Panel key={t} title={t} icon={<Globe className="w-4 h-4 text-primary" />} meta={tag}>
            <p className="text-sm text-zinc-400 leading-relaxed mb-4">{d}</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">Native</div><div className="font-semibold text-white mt-1" style={MONO}>{c.native}</div></div>
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-3"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">Explorer</div><div className="font-semibold text-white mt-1">{c.explorerLabel}</div></div>
            </div>
            <div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500 mb-1.5">Token issuer</div>
            <CopyField value={c.unionIssuer} />
          </Panel>
        ))}
      </div>

      <Panel title="Our principles" icon={<ShieldCheck className="w-4 h-4 text-primary" />}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {principles.map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4"><h4 className="font-extrabold text-white flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-brand" />{t}</h4><p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{d}</p></div>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel title="Questions" icon={<Users className="w-4 h-4 text-primary" />}>
            <div className="space-y-2">
              {FAQ.map(([q, a], i) => (
                <div key={q} className="rounded-xl border border-white/[0.07] bg-white/[0.03]">
                  <button onClick={() => setOpen(open === i ? -1 : i)} className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left"><span className="font-bold text-white text-sm">{q}</span><ChevronDown className={`w-4 h-4 text-zinc-500 transition-transform ${open === i ? 'rotate-180 text-primary' : ''}`} /></button>
                  {open === i && <p className="px-4 pb-4 text-sm text-zinc-400 leading-relaxed">{a}</p>}
                </div>
              ))}
            </div>
          </Panel>
        </div>
        <Panel title="Backed by BONSAI" icon={<Landmark className="w-4 h-4 text-primary" />}>
          <p className="text-sm text-zinc-400 leading-relaxed">UnionCoin advances its humanitarian mission as part of BONSAI Finance &amp; Equity's XRPL venture portfolio, with the same builders behind the LUMA network.</p>
          <button onClick={() => go('charity')} className="btn-primary w-full mt-5 py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2"><Heart className="w-4 h-4" /> Be the change</button>
        </Panel>
      </div>
    </div>
  );
};

export default About;
