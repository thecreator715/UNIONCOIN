import React, { useState } from 'react';
import { useChain } from '../chain/ChainContext';
import { Panel, StatusDot, CopyField } from '../components/ui';
import { 
  Heart, 
  Send, 
  Infinity as InfinityIcon, 
  Zap, 
  ShieldCheck, 
  QrCode, 
  DollarSign, 
  CheckCircle2, 
  AlertCircle,
  RefreshCcw,
  Wallet,
  ArrowUpRight,
  Copy,
  ExternalLink,
  X
} from 'lucide-react';
import { Donation, RecurringDonation, ManualPayment } from '../types';

interface Props {
  onDonate: (donation: Donation) => void;
  onAddRecurring: (plan: RecurringDonation) => void;
  onAddUnprocessed: (payment: ManualPayment) => void;
}

const PAYPAL_EMAIL = "divercityrecords@gmail.com";

const CharityPage: React.FC<Props> = ({ onDonate, onAddRecurring, onAddUnprocessed }) => {
  const { cfg, stats: chain } = useChain();
  const native = cfg.native;
  const WALLET_ADDRESS = cfg.donationAddress;
  const [selectedMethod, setSelectedMethod] = useState<'PayPal' | 'XRP'>('PayPal');
  const [amount, setAmount] = useState<number>(100);
  const [isRecurring, setIsRecurring] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showWalletPopup, setShowWalletPopup] = useState(false);

  const handleAuthorize = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedMethod === 'XRP') {
      setShowWalletPopup(true);
      return;
    }

    processDonation();
  };

  const processDonation = () => {
    if (isRecurring) {
      const plan: RecurringDonation = {
        id: Math.random().toString(36).substr(2, 9),
        amount,
        frequency: 'monthly',
        currency: selectedMethod,
        charity: "UnionCoin Foundation",
        startDate: new Date().toLocaleDateString(),
        nextDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
        active: true
      };
      onAddRecurring(plan);
      if (selectedMethod === 'PayPal') {
        onAddUnprocessed({
          id: Math.random().toString(36).substr(2, 9),
          planId: plan.id,
          amount,
          charity: "UnionCoin Foundation (Monthly)",
          payee: PAYPAL_EMAIL,
          status: 'unprocessed',
          createdAt: new Date().toLocaleDateString(),
          method: 'PayPal'
        });
      }
    } else {
      onDonate({
        id: Date.now().toString(),
        amount: amount,
        currency: selectedMethod,
        charity: "UnionCoin Foundation",
        date: new Date().toLocaleDateString()
      });
      if (selectedMethod === 'PayPal') {
        onAddUnprocessed({
          id: Math.random().toString(36).substr(2, 9),
          amount,
          charity: "UnionCoin Foundation (One-time)",
          payee: PAYPAL_EMAIL,
          status: 'unprocessed',
          createdAt: new Date().toLocaleDateString(),
          method: 'PayPal'
        });
      }
    }

    if (selectedMethod === 'PayPal') {
      const paypalUrl = `https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=${encodeURIComponent(PAYPAL_EMAIL)}&amount=${amount}&currency_code=USD&item_name=UnionCoin%20Foundation%20Donation`;
      window.open(paypalUrl, '_blank');
    }
  };

  const copyAddress = () => {
    try { navigator.clipboard.writeText(WALLET_ADDRESS); } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    processDonation();
  };

  const MONO: React.CSSProperties = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" };
  const next = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString();
  const xp = Math.max(0, Math.floor(amount || 0));

  return (
    <div className="space-y-4 pb-10">
      {/* ===== Hero ===== */}
      <section className="hero-panel rounded-[1.75rem] p-6 lg:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden">
        <div className="space-y-3 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/25 text-[10px] font-extrabold tracking-[0.2em] uppercase text-primary">
            <Heart className="w-3 h-3" /> Official donation hub
          </div>
          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.05] text-white">The Heart of <span className="gradient-text">UnionCoin</span></h1>
          <p className="text-sm lg:text-base text-zinc-400 max-w-2xl leading-snug">Support the global non-profit mission directly. Give once, or sustain our projects with a monthly commitment.</p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden sm:grid grid-cols-2 gap-2 text-xs">
            {[['Network', cfg.name], ['Status', chain.status === 'online' ? 'synced' : chain.status], ['Ledger', chain.ledgerIndex != null ? `#${chain.ledgerIndex.toLocaleString()}` : '—'], ['Treasury', `${WALLET_ADDRESS.slice(0, 6)}…${WALLET_ADDRESS.slice(-4)}`]].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white/[0.04] border border-white/[0.07] px-3 py-2 min-w-[120px]">
                <div className="text-[10px] tracking-[0.12em] uppercase text-zinc-500 flex items-center gap-1.5">{k === 'Status' && <StatusDot state={chain.status} />}{k}</div>
                <div className="text-white font-semibold truncate" style={MONO} data-keep-chain>{v}</div>
              </div>
            ))}
          </div>
          <div className="w-20 h-20 rounded-3xl bg-brand grid place-items-center text-white shrink-0" style={{ boxShadow: '0 0 40px -8px var(--primary-glow)' }}>
            <InfinityIcon className="w-10 h-10" />
          </div>
        </div>
      </section>

      {/* ===== Impact config ===== */}
      <Panel title="Impact config" icon={<ShieldCheck className="w-4 h-4 text-primary" />} meta={isRecurring ? 'Monthly' : 'One-time'}>
        <form onSubmit={handleAuthorize} className="grid gap-4 lg:grid-cols-2 lg:gap-8">
          <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.07]">
            {([[false, 'One-time'], [true, 'Recurring']] as const).map(([v, label]) => (
              <button key={label} type="button" onClick={() => setIsRecurring(v)}
                className={`py-2 rounded-lg text-sm font-bold transition-all ${isRecurring === v ? 'text-white' : 'text-zinc-400 hover:text-white'}`}
                style={isRecurring === v ? { background: 'var(--primary-gradient)' } : undefined}>{label}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([['XRP', native, 'Fast & native', Zap], ['PayPal', 'PayPal', 'Manual fulfilment', Send]] as const).map(([id, label, sub, Icon]) => (
              <button key={id} type="button" onClick={() => setSelectedMethod(id as 'XRP' | 'PayPal')}
                className={`rounded-2xl border p-3 flex items-center gap-3 text-left transition-all ${selectedMethod === id ? 'border-primary bg-primary/10 text-white' : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'}`}>
                <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${selectedMethod === id ? 'bg-brand text-white' : 'bg-white/[0.06]'}`}><Icon className="w-4 h-4" /></span>
                <span className="min-w-0"><span className="block text-sm font-bold">{label}</span><span className="block text-[10px] text-zinc-500">{sub}</span></span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[25, 50, 100, 250].map((v) => (
              <button key={v} type="button" onClick={() => setAmount(v)}
                className={`py-2 rounded-xl text-sm font-bold border transition-all ${amount === v ? 'text-white border-primary bg-primary/15' : 'text-zinc-400 border-white/10 bg-white/[0.03] hover:text-white'}`} style={MONO}>${v}</button>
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
            {[['Destination', 'UnionCoin Foundation'], ['Via', selectedMethod === 'PayPal' ? 'PayPal' : cfg.name], [isRecurring ? 'Next charge' : 'Frequency', isRecurring ? next : 'Once'], ['XP earned', `+${xp}`]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-3 py-2"><span className="text-zinc-500">{k}</span><span className="text-white font-semibold" style={MONO}>{v}</span></div>
            ))}
          </div>
          <div className="mt-auto">
            <button type="submit" className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2">
              {isRecurring ? 'Start monthly plan' : 'Authorize'} {selectedMethod === 'PayPal' ? <ExternalLink className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
            </button>
          </div>
          </div>
        </form>
      </Panel>

      {/* ===== Treasury ===== */}
      <Panel title="Foundation treasury" icon={<Wallet className="w-4 h-4 text-primary" />} meta={selectedMethod === 'XRP' ? 'selected' : 'alternate'}>
        <div className={`grid gap-4 lg:grid-cols-2 lg:gap-8 transition-opacity ${selectedMethod === 'XRP' ? '' : 'opacity-60'}`}>
          <div className="flex flex-col gap-3">
          <div data-keep-chain><CopyField label="Verified ledger address" value={WALLET_ADDRESS} /></div>
          <button onClick={copyAddress}
            className={`w-full py-3 rounded-xl font-bold inline-flex items-center justify-center gap-2 transition-all ${copied ? 'bg-emerald-500 text-white' : 'btn-primary'}`}>
            {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copied ? 'Address copied' : 'Copy address & log gift'}
          </button>
          <a href={cfg.walletUrl} target="_blank" rel="noreferrer" className="btn-ghost w-full py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2">
            Open {cfg.walletLabel} <ExternalLink className="w-4 h-4" />
          </a>
          </div>
          <ol className="space-y-2 text-sm">
            {[`Open your ${cfg.walletLabel}`, `Send ${native} to the treasury address`, 'Your gift is logged to your giving activity'].map((t, i) => (
              <li key={t} className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/[0.05] px-3 py-2 text-zinc-300">
                <span className="w-6 h-6 rounded-lg bg-brand text-white grid place-items-center text-xs font-bold shrink-0">{i + 1}</span>{t}
              </li>
            ))}
          </ol>
        </div>
      </Panel>

      {/* ===== Notes ===== */}
      <Panel title="Good to know" icon={<AlertCircle className="w-4 h-4 text-primary" />}>
        <div className="grid gap-3 md:grid-cols-3 text-sm">
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-3">
            <p className="text-[10px] font-extrabold tracking-[0.16em] uppercase text-amber-300 mb-1">Security note</p>
            <p className="text-xs text-zinc-400 leading-relaxed">The treasury address is verified on the {cfg.name}. Contributions are prioritised for logistical activation.</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3">
            <p className="flex items-center gap-2 text-white font-bold text-sm mb-1"><RefreshCcw className="w-4 h-4 text-primary" /> Recurring gifts</p>
            <p className="text-xs text-zinc-400 leading-relaxed">Monthly plans are tracked on the Monthly Donations page where you can pause or review them.</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3">
            <p className="flex items-center gap-2 text-white font-bold text-sm mb-1"><Send className="w-4 h-4 text-primary" /> PayPal gifts</p>
            <p className="text-xs text-zinc-400 leading-relaxed">PayPal opens in a new tab and is fulfilled manually; the gift is logged as unprocessed until confirmed.</p>
          </div>
        </div>
      </Panel>

      {showWalletPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl">
          <div className="surface hairline relative w-full max-w-md p-6 space-y-4 bg-[#07080f]">
            <button onClick={() => setShowWalletPopup(false)} className="absolute top-3 right-3 p-2 rounded-lg text-zinc-400 hover:text-white"><X className="w-5 h-5" /></button>
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-brand grid place-items-center mx-auto text-white"><Zap className="w-6 h-6" /></div>
              <h3 className="text-xl font-extrabold text-white">{native} deployment</h3>
              <p className="text-xs text-zinc-500">Official foundation treasury</p>
            </div>
            <div data-keep-chain className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] break-all text-primary select-all" style={MONO}>{WALLET_ADDRESS}</div>
            <button onClick={copyAddress} className={`w-full py-3 rounded-xl font-bold inline-flex items-center justify-center gap-2 ${copied ? 'bg-emerald-500 text-white' : 'btn-primary'}`}>
              {copied ? <CheckCircle2 className="w-5 h-5" /> : <Copy className="w-5 h-5" />}{copied ? 'Address copied' : 'Copy address'}
            </button>
            <p className="text-[10px] text-zinc-500 text-center">Authorized deployments are logged in the impact stream instantly.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CharityPage;
