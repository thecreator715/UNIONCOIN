import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard, HandHeart, Coins, Trophy, Menu, X, Bell, RefreshCcw, CalendarDays, Heart, Info, MapPin, Edit2, Check,
  PieChart, ArrowLeftRight, Globe, Zap, ChevronsLeft, ChevronsRight, Infinity as InfinityIcon,
  Wallet, BookOpen, Target, HeartHandshake } from 'lucide-react';
import { AppState, Donation, UserStats, RecurringDonation, ManualPayment, CharityEvent } from './types';
import UnionDocs from './pages/UnionDocs';
import Dashboard from './pages/Dashboard';
import CharityPage from './pages/CharityPage';
import Volunteer from './pages/Volunteer';
import Tokens from './pages/Tokens';
import BadgesPage from './pages/BadgesPage';
import RecurringDonations from './pages/RecurringDonations';
import Events from './pages/Events';
import EventProfile from './pages/EventProfile';
import About from './pages/About';
import HelpMe from './pages/HelpMe';
import Trade from './pages/Trade';
import Portfolio from './pages/Portfolio';
import NetworkPage from './pages/NetworkPage';
import LumaNetworkPage from './pages/LumaNetworkPage';
import { useChain } from './chain/ChainContext';
import FundMe from './pages/FundMe';
import Goals from './pages/Goals';
import AutomatedDonations from './pages/AutomatedDonations';
import { sendNative } from './services/autopay';
import { recordDonation } from './services/donations';
import WalletPage from './pages/WalletPage';
import { ChainTextRewriter } from './chain/rewrite';
import { Logo, NetworkToggle, StatusDot } from './components/ui';

type PageId = AppState['currentPage'];

const INITIAL_STATS: UserStats = {
  donationsCount: 0, totalUSD: 0, totalXRP: 0, totalUnionCoin: 0, totalLOVE: 0, unionCoinBalance: 0, badges: ['5'], level: 1, xp: 0,
};

// Grouped navigation — same structure LoveCoin uses (group title + items)
const NAV: { title: string; items: { id: PageId; label: string; icon: React.ComponentType<any> }[] }[] = [
  { title: 'Home', items: [{ id: 'about', label: 'About', icon: Info }, { id: 'dashboard', label: 'Overview', icon: LayoutDashboard }] },
  {
    title: 'Give',
    items: [
      { id: 'charity', label: 'Charity', icon: Heart },
      { id: 'events', label: 'Deployments', icon: CalendarDays },
      { id: 'goals', label: 'Goals', icon: Target },
      { id: 'fundme', label: 'Fund Me', icon: HeartHandshake },
      { id: 'recurring', label: 'Automated Donations', icon: RefreshCcw },
      { id: 'volunteer', label: 'Become a Hero', icon: HandHeart },
      { id: 'help-me', label: 'Help Me', icon: MapPin },
    ],
  },
  {
    title: 'Markets',
    items: [
      { id: 'wallet', label: 'Wallet', icon: Wallet },
      { id: 'portfolio', label: 'Portfolio', icon: PieChart },
      { id: 'trade', label: 'Trade & Swap', icon: ArrowLeftRight },
      { id: 'tokens', label: 'Market', icon: Coins },
    ],
  },
  {
    title: 'Network',
    items: [
      { id: 'network', label: 'UNION Network', icon: Globe },
      { id: 'luma-network', label: 'LUMA Network', icon: Zap },
    ],
  },
  {
    title: 'Community',
    items: [
      { id: 'badges', label: 'Credentials', icon: Trophy },
      { id: 'docs', label: 'Union Docs', icon: BookOpen },
    ],
  },
];

const App: React.FC = () => {
  const { cfg, network, stats: chain } = useChain();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  const [state, setState] = useState<AppState>(() => {
    try {
      const saved = localStorage.getItem('unioncoin_state_v12');
      if (saved) return { ...JSON.parse(saved), theme: 'dark', currentPage: 'about', selectedEventId: undefined };
    } catch {}
    return { userName: 'HERO #042', stats: INITIAL_STATS, donations: [], recurringPlans: [], unprocessedPayments: [], events: [], theme: 'dark', currentPage: 'about' };
  });

  useEffect(() => { try { localStorage.setItem('unioncoin_state_v12', JSON.stringify(state)); } catch {} }, [state]);
  useEffect(() => { if (location.hash.startsWith('#fundme=')) setState((p) => ({ ...p, currentPage: 'fundme' })); }, []);
  useEffect(() => { if (editingName) nameRef.current?.focus(); }, [editingName]);
  useEffect(() => { mainRef.current?.scrollTo({ top: 0 }); }, [state.currentPage]);

  const setPage = (page: PageId, eventId?: string) => {
    setState((p) => ({ ...p, currentPage: page, selectedEventId: eventId }));
    setMenuOpen(false);
  };

  const handleUpdateName = (n: string) => { setState((p) => ({ ...p, userName: n || p.userName })); setEditingName(false); };

  const handleNewDonation = (d: Donation) => {
    setState((prev) => {
      const s = { ...prev.stats };
      s.donationsCount += 1;
      let xp = 0;
      if (d.currency === 'PayPal') { s.totalUSD += d.amount; xp = d.amount; }
      else if (d.currency === 'XRP') { s.totalXRP += d.amount; xp = d.amount; }
      else if (d.currency === 'UnionCoin') s.totalUnionCoin += d.amount;
      else if (d.currency === 'LOVE') s.totalLOVE += d.amount;
      else if (d.currency === 'USDM') { s.totalUSD += d.amount; xp = d.amount; }
      const total = (prev.stats.level - 1) * 100 + prev.stats.xp + xp;
      s.level = Math.floor(total / 100) + 1;
      s.xp = Math.floor(total % 100);
      return { ...prev, donations: [d, ...prev.donations], stats: s };
    });
  };
  const handleAddRecurring = (plan: RecurringDonation) => setState((p) => ({ ...p, recurringPlans: [...p.recurringPlans, plan] }));
  const handlePlanPatch = (id: string, patch: Partial<RecurringDonation>) => setState((p) => ({ ...p, recurringPlans: p.recurringPlans.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const handlePlanRemove = (id: string) => setState((p) => ({ ...p, recurringPlans: p.recurringPlans.filter((x) => x.id !== id) }));
  const handleAddUnprocessed = (pay: ManualPayment) => setState((p) => ({ ...p, unprocessedPayments: [pay, ...p.unprocessedPayments] }));
  const handleProcessPayment = (id: string) => setState((p) => ({ ...p, unprocessedPayments: p.unprocessedPayments.map((x) => (x.id === id ? { ...x, status: 'sent' } : x)) }));
  const handleCreateEvent = (e: CharityEvent) => setState((p) => ({ ...p, events: [e, ...p.events] }));

  // Monthly auto-pay runner: sends due plans from the saved in-browser wallet while the app is open.
  const chainCtx = useChain();
  const running = React.useRef(false);
  React.useEffect(() => {
    const tick = async () => {
      if (running.current || chainCtx.stats.status === 'offline') return;
      const net = chainCtx.cfg.name.includes('LUMA') ? 'LUMA' : 'XRPL';
      const due = state.recurringPlans.find((x) => x.active && x.autoPay && x.network === net && (x.nextTs ?? Infinity) <= Date.now());
      if (!due) return;
      running.current = true;
      try {
        const sent = await sendNative(chainCtx.request, net, chainCtx.cfg.donationAddress, due.amount);
        recordDonation({ network: net, method: 'XRP', amount: due.amount, recurring: true, planId: due.id, hash: sent.hash }).catch(() => {});
        const step = (due.frequency === 'daily' ? 1 : 30) * 24 * 60 * 60 * 1000;
        setState((p) => ({ ...p, recurringPlans: p.recurringPlans.map((x) => x.id === due.id ? { ...x, nextTs: Date.now() + step, nextDate: new Date(Date.now() + step).toLocaleDateString(), lastHash: sent.hash, lastError: undefined, paidCount: (x.paidCount || 0) + 1, totalPaid: (x.totalPaid || 0) + due.amount } : x) }));
      } catch (e: any) {
        setState((p) => ({ ...p, recurringPlans: p.recurringPlans.map((x) => x.id === due.id ? { ...x, autoPay: false, lastError: String(e.message || e) } : x) }));
      }
      running.current = false;
    };
    const t = setInterval(tick, 20000); tick();
    return () => clearInterval(t);
  }, [state.recurringPlans, chainCtx]);

  const renderPage = () => {
    switch (state.currentPage) {
      case 'charity': return <CharityPage onDonate={handleNewDonation} onAddRecurring={handleAddRecurring} onAddUnprocessed={handleAddUnprocessed} />;
      case 'volunteer': return <Volunteer userName={state.userName} />;
      case 'tokens': return <Tokens theme={state.theme} />;
      case 'badges': return <BadgesPage stats={state.stats} theme={state.theme} />;
      case 'recurring': return <AutomatedDonations plans={state.recurringPlans} onAdd={handleAddRecurring} onPatch={handlePlanPatch} onRemove={handlePlanRemove} card={<RecurringDonations plans={state.recurringPlans.filter((x) => !x.network)} unprocessed={state.unprocessedPayments} onAddPlan={handleAddRecurring} onAddUnprocessed={handleAddUnprocessed} onProcess={handleProcessPayment} />} />;
      case 'events': return <Events events={state.events} onCreateEvent={handleCreateEvent} onSelectEvent={(id) => setPage('event-profile', id)} />;
      case 'event-profile': return <EventProfile event={state.events.find((e) => e.id === state.selectedEventId)} onDonate={handleNewDonation} />;
      case 'about': return <About onNavigate={(p) => setPage(p as PageId)} />;
      case 'help-me': return <HelpMe />;
      case 'wallet': return <WalletPage />;
      case 'docs': return <UnionDocs />;
      case 'goals': return <Goals />;
      case 'fundme': return <FundMe />;
      case 'portfolio': return <Portfolio stats={state.stats} onNavigate={(p) => setPage(p as PageId)} />;
      case 'trade': return <Trade onNavigate={(p) => setPage(p as PageId)} />;
      case 'network': return <NetworkPage />;
      case 'luma-network': return <LumaNetworkPage />;
      default:
        return <Dashboard stats={state.stats} donations={state.donations} onDonate={handleNewDonation} events={state.events} onGoToEvent={(id) => setPage('event-profile', id)} onGoToRecurring={() => setPage('recurring')} />;
    }
  };

  const current = (() => {
    const id = state.currentPage === 'event-profile' ? 'events' : state.currentPage;
    for (const g of NAV) for (const i of g.items) if (i.id === id) return { group: g.title, label: state.currentPage === 'event-profile' ? 'Deployment Profile' : i.label };
    return { group: 'Overview', label: 'Overview' };
  })();

  const chainPill = (
    <button
      onClick={() => setPage('luma-network')}
      className="hidden lg:flex items-center gap-2.5 h-10 px-4 rounded-full bg-white/[0.04] border border-white/[0.08] hover:border-primary/40 cursor-pointer"
      title={chain.endpoint ?? ''}
    >
      <StatusDot state={chain.status} />
      <span className="text-[11px] font-extrabold tracking-[0.14em] text-zinc-300 uppercase">{cfg.short}</span>
      <span className="text-[12px] font-bold text-white num">{chain.ledgerIndex != null ? `#${chain.ledgerIndex.toLocaleString()}` : chain.status === 'offline' ? 'offline' : 'syncing'}</span>
    </button>
  );

  return (
    <div className="relative flex h-dvh w-screen overflow-hidden font-sans flex-col md:flex-row" style={{ height: '100dvh' }}>
      <ChainTextRewriter />
      <div className="app-backdrop" />
      <div className="app-grain" />

      {/* Mobile top bar */}
      <div className="md:hidden relative flex shrink-0 items-center justify-between z-[60] border-b border-white/[0.06]"
        style={{ background: 'rgba(6,6,10,.82)', backdropFilter: 'blur(20px)', paddingTop: 'calc(env(safe-area-inset-top, 12px) + 10px)', paddingBottom: 10, paddingLeft: 14, paddingRight: 10 }}>
        <button onClick={() => setPage('dashboard')} className="flex items-center gap-2.5 cursor-pointer">
          <Logo size={30} />
          <span className="text-[15px] font-black tracking-tight text-white">Union<span className="text-primary">Coin</span></span>
        </button>
        <div className="flex items-center gap-2.5">
          <NetworkToggle compact />
          <button onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu" className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white cursor-pointer">
            {menuOpen ? <X size={20} className="text-primary" /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-[55] overflow-y-auto" style={{ background: 'rgba(4,4,6,.96)', backdropFilter: 'blur(24px)' }}>
          <div className="pt-[calc(env(safe-area-inset-top,12px)+84px)] px-5 pb-16">
            {NAV.map((g) => (
              <div key={g.title} className="mb-6">
                <div className="px-2 pb-2 text-[10px] font-extrabold uppercase tracking-[0.26em] text-zinc-600">{g.title}</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {g.items.map((it) => (
                    <button key={it.id} onClick={() => setPage(it.id)}
                      className={`flex items-center gap-3 px-4 h-14 rounded-2xl border text-left cursor-pointer ${state.currentPage === it.id ? 'text-white border-primary/40' : 'text-zinc-400 border-white/[0.07] bg-white/[0.03]'}`}
                      style={state.currentPage === it.id ? { background: 'linear-gradient(120deg, rgb(var(--primary-rgb)/.25), rgb(var(--primary-rgb)/.06))' } : undefined}>
                      <it.icon size={18} className={state.currentPage === it.id ? 'text-primary' : ''} />
                      <span className="text-[13px] font-semibold leading-tight">{it.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button onClick={() => setPage('charity')} className="w-full h-14 rounded-2xl btn-primary">Donate to UnionCoin</button>
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className={`hidden md:flex relative h-full z-30 shrink-0 flex-col border-r border-white/[0.06] transition-[width] duration-500 ${collapsed ? 'w-[84px]' : 'w-[17.5rem]'}`}
        style={{ background: 'linear-gradient(180deg, rgba(8,8,12,.9), rgba(4,4,6,.95))', backdropFilter: 'blur(24px)' }}>
        <div className="absolute inset-x-0 top-0 h-48 pointer-events-none" style={{ background: 'radial-gradient(240px 160px at 30% 0%, rgb(var(--primary-rgb)/.18), transparent 70%)' }} />
        <button onClick={() => setPage('dashboard')} className={`relative flex items-center gap-3 h-[68px] px-5 border-b border-white/[0.05] cursor-pointer ${collapsed ? 'justify-center px-0' : ''}`}>
          <Logo size={38} />
          {!collapsed && (
            <div className="text-left leading-none">
              <div className="text-xl font-black tracking-tight text-white">Union<span className="text-primary">Coin</span></div>
              <div className="text-[9px] font-bold tracking-[0.2em] uppercase text-zinc-500 mt-1">Humanitarian · {cfg.short}</div>
            </div>
          )}
        </button>
        <nav className="relative flex-1 overflow-y-auto custom-scrollbar px-3 py-4 space-y-5">
          {NAV.map((g) => (
            <div key={g.title}>
              {!collapsed && <div className="px-3 pb-2 text-[10px] font-extrabold uppercase tracking-[0.26em] text-zinc-600">{g.title}</div>}
              <div className="space-y-1">
                {g.items.map((it) => {
                  const active = state.currentPage === it.id || (it.id === 'events' && state.currentPage === 'event-profile');
                  return (
                    <button key={it.id} onClick={() => setPage(it.id)} title={it.label}
                      className={`relative w-full flex items-center gap-3 h-11 rounded-xl text-left cursor-pointer transition-all ${collapsed ? 'justify-center' : 'px-3'} ${active ? 'text-white border border-primary/35' : 'text-zinc-400 hover:text-white hover:bg-white/[0.04] border border-transparent'}`}
                      style={active ? { background: 'linear-gradient(120deg, rgb(var(--primary-rgb)/.22), rgb(var(--primary-rgb)/.05))' } : undefined}>
                      <it.icon size={18} className={active ? 'text-primary' : ''} />
                      {!collapsed && <span className="text-[13px] font-semibold">{it.label}</span>}
                      {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-primary" style={{ boxShadow: '0 0 12px var(--primary-color)' }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="relative p-3 border-t border-white/[0.05] space-y-2">
          {!collapsed && <button onClick={() => setPage('charity')} className="w-full btn-primary">Donate</button>}
          <button onClick={() => setCollapsed(!collapsed)} className="w-full h-10 rounded-xl flex items-center justify-center gap-2 text-zinc-500 hover:text-white hover:bg-white/[0.04] cursor-pointer text-[11px] font-bold uppercase tracking-widest">
            {collapsed ? <ChevronsRight size={16} /> : <><ChevronsLeft size={16} /> Collapse</>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main ref={mainRef} className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar">
        <div className="hidden md:flex sticky top-0 z-40 items-center justify-between gap-6 px-10 h-[68px] border-b border-white/[0.05]"
          style={{ background: 'linear-gradient(180deg, rgba(4,4,6,.85), rgba(4,4,6,.55))', backdropFilter: 'blur(18px) saturate(140%)' }}>
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.24em] text-zinc-600">{current.group}</span>
            <span className="text-zinc-700">/</span>
            <span className="text-sm font-bold text-white truncate">{current.label}</span>
          </div>
          <div className="flex items-center gap-4">
            {chainPill}
            <NetworkToggle />
            <div className="flex items-center gap-2 h-10 px-4 rounded-full bg-primary/10 border border-primary/25" title="UNION donated through this app">
              <InfinityIcon size={14} className="text-primary" />
              <span className="text-xs font-extrabold text-white num">{Math.floor(state.stats.totalUnionCoin).toLocaleString()}</span>
              <span className="text-[10px] font-bold text-zinc-400 tracking-widest">UNION</span>
            </div>
            <div className="relative p-2 rounded-xl hover:bg-white/5 cursor-pointer"><Bell size={18} className="text-zinc-400" /><span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary animate-pulse" /></div>
            <div className="flex items-center gap-3 pl-4 border-l border-white/10">
              <div className="text-right flex flex-col items-end">
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <input ref={nameRef} defaultValue={state.userName}
                      className="bg-black/40 border border-primary/50 rounded px-2 py-0.5 text-sm font-extrabold text-white outline-none w-32"
                      onBlur={(e) => handleUpdateName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleUpdateName((e.target as HTMLInputElement).value)} />
                    <Check size={14} className="text-emerald-500" />
                  </div>
                ) : (
                  <div className="flex items-center gap-2 cursor-pointer group" onClick={() => setEditingName(true)}>
                    <Edit2 size={11} className="text-white/20 group-hover:text-primary transition-colors" />
                    <p className="text-sm font-extrabold text-white leading-none">{state.userName}</p>
                  </div>
                )}
                <span className="text-[9px] font-extrabold px-2 py-0.5 bg-primary/15 text-primary rounded-md border border-primary/30 mt-1 tracking-wider">LEVEL {state.stats.level}</span>
              </div>
              <Logo size={38} />
            </div>
          </div>
        </div>

        <div className={`mx-auto px-4 md:px-8 relative w-full max-w-none py-5`}>
          <div className="rise" key={`${network}-${state.currentPage}-${state.selectedEventId ?? ''}`}>{renderPage()}</div>
        </div>
      </main>
    </div>
  );
};

export default App;
