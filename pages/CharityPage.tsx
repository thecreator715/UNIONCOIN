import React, { useCallback, useEffect, useState } from 'react';
import { recordDonation, fetchDonations, donorId, DonationRecord } from '../services/donations';
import { useChain } from '../chain/ChainContext';
import { sendNative, activeWallet } from '../services/autopay';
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
  X,
  History
} from 'lucide-react';
import { Donation, RecurringDonation, ManualPayment } from '../types';

interface Props {
  onDonate: (donation: Donation) => void;
  onAddRecurring: (plan: RecurringDonation) => void;
  onAddUnprocessed: (payment: ManualPayment) => void;
}

const PAYPAL_EMAIL = "divercityrecords@gmail.com";

const CharityPage: React.FC<Props> = ({ onDonate, onAddRecurring, onAddUnprocessed }) => {
  const { cfg, stats: chain, request } = useChain();
  const native = cfg.native;
  const WALLET_ADDRESS = cfg.donationAddress;
  const [selectedMethod, setSelectedMethod] = useState<'PayPal' | 'XRP'>('PayPal');
  const [amount, setAmount] = useState<number>(100);
  const [isRecurring, setIsRecurring] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showWalletPopup, setShowWalletPopup] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [syncMsg, setSyncMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [autoPay, setAutoPay] = useState(false);
  const [records, setRecords] = useState<DonationRecord[] | null>(null);
  const [recErr, setRecErr] = useState('');
  const net = cfg.name.includes('LUMA') ? 'LUMA' : 'XRPL';

  const loadRecords = useCallback(() => {
    fetchDonations().then((r) => { setRecords(r.records); setRecErr(''); }).catch((e) => setRecErr(String(e.message || e)));
  }, []);
  useEffect(() => { loadRecords(); }, [loadRecords]);

  const pickMethod = (m: 'PayPal' | 'XRP') => { setSelectedMethod(m); if (m === 'PayPal') setIsRecurring(false); };
  const pickRecurring = (v: boolean) => { setIsRecurring(v); if (v) setSelectedMethod('XRP'); };

  const handleAuthorize = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedMethod === 'XRP' && isRecurring && autoPay) { startAutoPay(); return; }
    if (selectedMethod === 'XRP') {
      setShowWalletPopup(true);
      return;
    }

    processDonation();
  };

  const startAutoPay = async () => {
    setBusy(true); setSyncMsg(null);
    try {
      const sent = await sendNative(request, net, WALLET_ADDRESS, amount);
      setBusy(false);
      await processDonation(sent.hash, true);
    } catch (e: any) { setBusy(false); setSyncMsg({ ok: false, text: `Auto-pay not started: ${e.message || e}` }); }
  };

  const processDonation = async (hash?: string, auto?: boolean) => {
    let logged = amount;
    setBusy(true); setSyncMsg(null);
    const planId = isRecurring ? Math.random().toString(36).substr(2, 9) : undefined;
    try {
      const r = await recordDonation({ network: net, method: selectedMethod, amount, recurring: isRecurring, planId, hash: hash || undefined });
      logged = r.record.amount;
      setSyncMsg({ ok: true, text: r.record.verified ? `Verified on the ledger: ${r.record.amount} ${native} received.` : r.record.status === 'pending' ? 'Recorded as pending until the PayPal payment is confirmed.' : 'Pledge recorded. Add the transaction hash after sending to verify it.' });
      loadRecords();
    } catch (e: any) {
      if (hash) { setBusy(false); setSyncMsg({ ok: false, text: `Not recorded: ${e.message || e}` }); return false; }
      setSyncMsg({ ok: false, text: `Saved on this device only (sync failed: ${e.message || e}).` });
    }
    setBusy(false);
    if (isRecurring) {
      const plan: RecurringDonation = {
        id: Math.random().toString(36).substr(2, 9),
        amount,
        frequency: 'monthly',
        currency: 'XRP',
        charity: "UnionCoin Foundation",
        startDate: new Date().toLocaleDateString(),
        nextDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
        active: true,
        autoPay: !!auto,
        network: net,
        nextTs: Date.now() + 30 * 24 * 60 * 60 * 1000,
        lastHash: hash
      };
      onAddRecurring(plan);
    } else {
      onDonate({
        id: Date.now().toString(),
        amount: logged,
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
    return true;
  };

  const copyAddress = () => {
    try { navigator.clipboard.writeText(WALLET_ADDRESS); } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const logSent = async () => { const ok = await processDonation(txHash.trim()); if (ok !== false) { setShowWalletPopup(false); setTxHash(''); } };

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
              <button key={label} type="button" onClick={() => pickRecurring(v)}
                className={`py-2 rounded-lg text-sm font-bold transition-all ${isRecurring === v ? 'text-white' : 'text-zinc-400 hover:text-white'}`}
                style={isRecurring === v ? { background: 'var(--primary-gradient)' } : undefined}>{label}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([['XRP', native, 'Fast & native', Zap], ['PayPal', 'PayPal', 'Manual fulfilment', Send]] as const).map(([id, label, sub, Icon]) => (
              <button key={id} type="button" onClick={() => pickMethod(id as 'XRP' | 'PayPal')}
                className={`rounded-2xl border p-3 flex items-center gap-3 text-left transition-all ${selectedMethod === id ? 'border-primary bg-primary/10 text-white' : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'}`}>
                <span className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${selectedMethod === id ? 'bg-brand text-white' : 'bg-white/[0.06]'}`}><Icon className="w-4 h-4" /></span>
                <span className="min-w-0"><span className="block text-sm font-bold">{label}</span><span className="block text-[10px] text-zinc-500">{sub}</span></span>
              </button>
            ))}
          </div>
          {isRecurring && selectedMethod === 'XRP' && (
            <label className="flex items-start gap-2 text-xs text-zinc-300 rounded-xl border border-white/10 bg-white/[0.03] p-3 cursor-pointer">
              <input type="checkbox" checked={autoPay} onChange={(e) => setAutoPay(e.target.checked)} className="mt-0.5" />
              <span><b className="text-white">Auto-pay monthly from my connected wallet</b> — sends {amount} {native} now and every month to the foundation while this app is open. No app fee; only the ledger network fee.{!activeWallet(net) && <span className="text-amber-400"> No saved {net} wallet yet — add one on the Wallet page.</span>}</span>
            </label>
          )}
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
            {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copied ? 'Address copied' : 'Copy address'}
          </button>
          <button onClick={() => { setSelectedMethod('XRP'); setShowWalletPopup(true); }} className="btn-ghost w-full py-2.5 rounded-xl text-sm font-bold">I sent a gift — log it</button>
          <a href={cfg.walletUrl} target="_blank" rel="noreferrer" className="btn-ghost w-full py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2">
            Open {cfg.walletLabel} <ExternalLink className="w-4 h-4" />
          </a>
          </div>
          <ol className="space-y-2 text-sm">
            {[`Open your ${cfg.walletLabel}`, `Send ${native} to the treasury address`, 'Log it with your transaction hash and it is verified on the ledger'].map((t, i) => (
              <li key={t} className="flex items-center gap-3 rounded-xl bg-white/[0.03] border border-white/[0.05] px-3 py-2 text-zinc-300">
                <span className="w-6 h-6 rounded-lg bg-brand text-white grid place-items-center text-xs font-bold shrink-0">{i + 1}</span>{t}
              </li>
            ))}
          </ol>
        </div>
      </Panel>

      {/* ===== Giving record ===== */}
      <Panel title="Your giving record" icon={<History className="w-4 h-4 text-primary" />} meta="Synced">
        {syncMsg && !showWalletPopup && <p className={`text-xs mb-3 ${syncMsg.ok ? 'text-emerald-400' : 'text-amber-400'}`}>{syncMsg.text}</p>}
        {recErr && <p className="text-xs text-amber-400 mb-3">Could not load the synced record: {recErr}</p>}
        {!records ? <p className="text-sm text-zinc-500 py-6 text-center">{recErr ? '—' : 'Loading…'}</p> : records.length === 0 ? (
          <p className="text-sm text-zinc-500 py-6 text-center">No gifts recorded yet.</p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-xs">
              {[['Verified', records.filter((r) => r.status === 'confirmed').reduce((a, r) => a + r.amount, 0).toLocaleString(undefined, { maximumFractionDigits: 4 }) + ' ' + native], ['Pending / pledged', String(records.filter((r) => r.status !== 'confirmed').length)], ['Gifts', String(records.length)]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-white/[0.04] border border-white/[0.07] px-3 py-2"><div className="text-[10px] tracking-[0.12em] uppercase text-zinc-500">{k}</div><div className="text-white font-semibold" style={MONO}>{v}</div></div>
              ))}
            </div>
            <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.07] overflow-hidden">
              {records.slice(0, 12).map((r) => (
                <div key={r.id} className="flex items-center gap-3 px-3 py-2 text-xs">
                  <span className="text-zinc-500 w-24 shrink-0">{new Date(r.t).toLocaleDateString()}</span>
                  <span className="text-white font-semibold" style={MONO}>{r.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {r.method === 'PayPal' ? 'USD' : r.net === 'LUMA' ? 'LUMA' : 'XRP'}</span>
                  <span className="text-zinc-400">{r.method}{r.recurring ? ' · monthly' : ''}</span>
                  <span className={`ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${r.status === 'confirmed' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>{r.status}</span>
                  {r.hash && <a href={`${cfg.explorer}/tx/${r.hash}`} target="_blank" rel="noreferrer" className="text-primary"><ExternalLink className="w-3.5 h-3.5" /></a>}
                </div>
              ))}
            </div>
          </div>
        )}
        <p className="text-[10px] text-zinc-500 mt-3">Kept by the donation Worker under donor ID <span style={MONO}>{donorId()}</span>. Confirmed means the payment to the treasury was verified on the ledger.</p>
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
            <p className="text-xs text-zinc-400 leading-relaxed">Recurring gifts are XRP/LUMA only. Auto-pay plans are managed on the Automated Donations page.</p>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3">
            <p className="flex items-center gap-2 text-white font-bold text-sm mb-1"><Send className="w-4 h-4 text-primary" /> PayPal gifts</p>
            <p className="text-xs text-zinc-400 leading-relaxed">PayPal is one-time only. It opens in a new tab and is fulfilled manually; the gift stays pending until confirmed.</p>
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
            <div className="space-y-2">
              <label className="text-[10px] font-extrabold tracking-[0.14em] uppercase text-zinc-500">After sending: transaction hash (optional, verifies the gift)</label>
              <input value={txHash} onChange={(e) => setTxHash(e.target.value)} placeholder="64-character transaction hash" spellCheck={false}
                className="w-full rounded-xl bg-white/[0.04] border border-white/10 py-2.5 px-3 text-xs text-white outline-none focus:border-primary" style={MONO} />
              <button onClick={logSent} disabled={busy} className="btn-primary w-full py-3 rounded-xl font-extrabold disabled:opacity-50">{busy ? 'Checking the ledger…' : txHash.trim() ? 'Verify & log gift' : `Log ${amount} ${native} pledge`}</button>
              {syncMsg && <p className={`text-xs ${syncMsg.ok ? 'text-emerald-400' : 'text-rose-400'}`}>{syncMsg.text}</p>}
            </div>
            <p className="text-[10px] text-zinc-500 text-center">Without a hash the gift is recorded as a pledge, not as received funds.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CharityPage;
