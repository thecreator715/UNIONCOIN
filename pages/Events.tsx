import React, { useState } from 'react';
import { MapPin, Infinity as InfinityIcon, ShieldAlert, Check, Clock, Link as LinkIcon, Plus, Target, Layers, Heart } from 'lucide-react';
import { CharityEvent, EventCategory } from '../types';
import { Hero, Panel, Modal, Seg, inputCls, labelCls, MONO } from '../components/ui';

interface EventsProps {
  events: CharityEvent[];
  onCreateEvent: (event: CharityEvent) => void;
  onSelectEvent: (id: string) => void;
}

const CATEGORIES: EventCategory[] = ['Crisis Relief', 'Medical', 'Education', 'Community', 'Environment', 'Technology'];
const PAYMENT_METHODS = ['PayPal', 'UnionCoin', 'XRP', 'USDM', 'LOVE'];

const Events: React.FC<EventsProps> = ({ events, onCreateEvent, onSelectEvent }) => {
  const [showCreate, setShowCreate] = useState(false);
  const [category, setCategory] = useState<EventCategory>('Community');
  const [methods, setMethods] = useState<string[]>(['PayPal', 'UnionCoin']);
  const [customLink, setCustomLink] = useState(false);

  const toggle = (m: string) => setMethods((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]));

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    onCreateEvent({
      id: Math.random().toString(36).substr(2, 9),
      title: fd.get('title') as string,
      description: fd.get('description') as string,
      location: fd.get('location') as string,
      goal: Number(fd.get('goal')),
      raised: 0,
      creator: 'Hero #042',
      unionCoinLink: customLink ? (fd.get('customLink') as string) : 'https://union-coin.com',
      createdAt: new Date().toLocaleDateString(),
      endDate: fd.get('endDate') as string,
      category,
      acceptedMethods: methods as any,
      tags: ((fd.get('tags') as string) || '').split(',').map((t) => t.trim()).filter(Boolean),
      status: 'active',
    });
    setShowCreate(false); setMethods(['PayPal', 'UnionCoin']); setCustomLink(false);
  };

  const raised = events.reduce((a, e) => a + e.raised, 0);
  const goal = events.reduce((a, e) => a + e.goal, 0);

  return (
    <div className="space-y-4 pb-10">
      <Hero eyebrow={<><ShieldAlert className="w-3 h-3" /> Operational command</>}
        title={<>Mission <span className="gradient-text">Headquarters</span></>}
        subtitle="Define the objective. Localize the deployment. Mobilize the UnionCoin network for maximum humanitarian impact."
        actions={<button onClick={() => setShowCreate(true)} className="btn-primary px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2"><Plus className="w-4 h-4" /> Initialize mission</button>}
        right={<div className="w-20 h-20 rounded-3xl bg-brand grid place-items-center text-white" style={{ boxShadow: '0 0 40px -8px var(--primary-glow)' }}><InfinityIcon className="w-10 h-10" /></div>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[['Active missions', events.length, <Layers key="a" className="w-3.5 h-3.5" />], ['Raised', `$${raised.toLocaleString()}`, <Heart key="b" className="w-3.5 h-3.5" />], ['Combined target', `$${goal.toLocaleString()}`, <Target key="c" className="w-3.5 h-3.5" />], ['Funded', goal ? `${Math.min(100, Math.round((raised / goal) * 100))}%` : '—', <Check key="d" className="w-3.5 h-3.5" />]].map(([k, v, i]) => (
          <div key={k as string} className="surface hairline px-4 py-3">
            <div className="flex items-center justify-between text-zinc-500"><span className="text-[10px] tracking-[0.14em] uppercase font-bold">{k}</span><span className="text-primary">{i}</span></div>
            <div className="text-lg font-semibold text-white mt-1" style={MONO}>{v}</div>
          </div>
        ))}
      </div>

      <Panel title="Live deployments" icon={<Layers className="w-4 h-4 text-primary" />} meta={`${events.length} active`}>
        {events.length === 0 ? (
          <div className="py-14 text-center text-zinc-500 text-sm">No active deployments identified. Initialize your first mission above.</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {events.map((ev) => {
              const pct = ev.goal ? Math.min((ev.raised / ev.goal) * 100, 100) : 0;
              return (
                <button key={ev.id} onClick={() => onSelectEvent(ev.id)} className="surface surface-hover rounded-2xl p-4 text-left flex flex-col gap-3 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <span className="w-10 h-10 rounded-xl bg-brand grid place-items-center text-white shrink-0"><InfinityIcon className="w-5 h-5" /></span>
                    <span className="px-2.5 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary text-[10px] font-extrabold tracking-wider uppercase">{ev.category}</span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-lg font-extrabold text-white truncate">{ev.title}</h4>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-zinc-500 mt-1">
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3 text-primary" />{ev.location}</span>
                      {ev.endDate && <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3 text-amber-400" />{ev.endDate}</span>}
                    </div>
                  </div>
                  <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{ev.description}</p>
                  <div className="flex flex-wrap gap-1.5">{ev.acceptedMethods.map((m) => <span key={m} className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-[10px] font-bold text-zinc-400">{m}</span>)}</div>
                  <div className="mt-auto">
                    <div className="flex justify-between text-xs mb-1.5"><span className="text-white font-semibold" style={MONO}>${ev.raised.toLocaleString()}</span><span className="text-zinc-500" style={MONO}>of ${ev.goal.toLocaleString()}</span></div>
                    <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--primary-gradient)', boxShadow: '0 0 12px var(--primary-glow)' }} /></div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Panel>

      {showCreate && (
        <Modal wide title="Launch mission" sub="Decentralized initiative config" onClose={() => setShowCreate(false)}>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <div><label className={labelCls}>Mission objective name</label><input name="title" required placeholder="Impact Pulse #042" className={inputCls} /></div>
                <div><label className={labelCls}>Deployment sector</label><input name="location" required placeholder="Global Distribution" className={inputCls} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelCls}>Target ($)</label><input name="goal" type="number" required placeholder="5000" className={inputCls} /></div>
                  <div><label className={labelCls}>Deadline</label><input name="endDate" type="date" className={inputCls} /></div>
                </div>
                <div><label className={labelCls}>Tags (comma separated)</label><input name="tags" placeholder="food, relief" className={inputCls} /></div>
              </div>
              <div className="space-y-3">
                <div>
                  <label className={labelCls}>Category</label>
                  <div className="grid grid-cols-2 gap-2">
                    {CATEGORIES.map((c) => (
                      <button key={c} type="button" onClick={() => setCategory(c)} className={`py-2 rounded-xl text-xs font-bold border transition-all ${category === c ? 'text-white border-primary bg-primary/15' : 'text-zinc-400 border-white/10 bg-white/[0.03]'}`}>{c}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Official resource link</label>
                  <Seg value={customLink ? 'custom' : 'default'} onChange={(v) => setCustomLink(v === 'custom')} options={[{ id: 'default', label: 'union-coin.com' }, { id: 'custom', label: 'Custom URL' }]} />
                  {customLink && <div className="relative mt-2"><LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" /><input name="customLink" required placeholder="https://mission-data.org" className={`${inputCls} pl-9`} /></div>}
                </div>
                <div>
                  <label className={labelCls}>Accepted assets</label>
                  <div className="flex flex-wrap gap-2">
                    {PAYMENT_METHODS.map((m) => (
                      <button key={m} type="button" onClick={() => toggle(m)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 ${methods.includes(m) ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-300' : 'bg-white/[0.03] border-white/10 text-zinc-500'}`}>{methods.includes(m) && <Check className="w-3 h-3" />}{m}</button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div><label className={labelCls}>Objective briefing</label><textarea name="description" rows={3} required placeholder="Detail the humanitarian impact..." className={inputCls} /></div>
            <button type="submit" className="btn-primary w-full py-3 rounded-xl font-extrabold">Initialize mission hub</button>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Events;
