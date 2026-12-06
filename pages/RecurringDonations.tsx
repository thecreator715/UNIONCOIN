import { useChain } from '../chain/ChainContext';
import { Hero, Panel, MONO } from '../components/ui';
import { Modal as UiModal } from '../components/ui';
import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  CheckCircle2, 
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  X,
  History,
  Zap,
  Sparkles,
  Baby,
  Utensils,
  Rocket,
  Globe,
  Trophy,
  ArrowRight,
  Receipt,
  CreditCard,
  CalendarCheck,
  TrendingUp,
  Download,
  Infinity,
  Gift,
  Link as LinkIcon,
  Package
} from 'lucide-react';
import { RecurringDonation, ManualPayment } from '../types';

interface Props {
  plans: RecurringDonation[];
  unprocessed: ManualPayment[];
  onAddPlan: (plan: RecurringDonation) => void;
  onAddUnprocessed: (payment: ManualPayment) => void;
  onProcess: (id: string) => void;
}

const STRIPE_LINK = "https://buy.stripe.com/6oUeV7cgT3EC2Zs8KFbII06";

const RecurringDonations: React.FC<Props> = ({ plans, onAddPlan }) => {
  const { cfg, isLuma } = useChain();
  const TRUSTLINE_LINK = isLuma ? cfg.walletUrl : `https://xrpl.services/?issuer=${cfg.unionIssuer}&currency=${cfg.unionCodes[1]}&limit=50000000000`;
  const [showTrackModal, setShowTrackModal] = useState(false);
  const [stripeAmount, setStripeAmount] = useState<number>(1);
  const [animateRewards, setAnimateRewards] = useState(false);
  
  // Billing Dashboard State
  const [countdown, setCountdown] = useState<string>("Calculating...");
  const [monthlyTotal, setMonthlyTotal] = useState(0);
  const [billingHistory, setBillingHistory] = useState<{date: string, amount: number, id: string}[]>([]);

  useEffect(() => {
    setAnimateRewards(true);
    const timer = setTimeout(() => setAnimateRewards(false), 300);
    return () => clearTimeout(timer);
  }, [stripeAmount]);

  useEffect(() => {
    // Calculate Dashboard Metrics from local plans
    const total = plans.reduce((acc, curr) => acc + curr.amount, 0);
    setMonthlyTotal(total);

    // Calculate Next Billing Date (Simplified: Assume all charge on the day they were created)
    if (plans.length > 0) {
      const now = new Date();
      // Find next occurrence
      const nextDates = plans.map(p => {
        const start = new Date(p.startDate);
        const day = start.getDate();
        let next = new Date(now.getFullYear(), now.getMonth(), day);
        if (next < now) {
          next = new Date(now.getFullYear(), now.getMonth() + 1, day);
        }
        return next;
      });
      const nextBill = new Date(Math.min(...nextDates.map(d => d.getTime())));
      
      const updateCountdown = () => {
        const diff = nextBill.getTime() - new Date().getTime();
        if (diff <= 0) {
          setCountdown("Processing...");
          return;
        }
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        setCountdown(`${days}d ${hours}h`);
      };
      
      updateCountdown();
      const interval = setInterval(updateCountdown, 60000); // Update every minute
      return () => clearInterval(interval);
    } else {
      setCountdown("Inactive");
    }
  }, [plans]);

  useEffect(() => {
    // Generate simulated billing history
    const history: {date: string, amount: number, id: string}[] = [];
    plans.forEach(plan => {
      const start = new Date(plan.startDate);
      const now = new Date();
      let current = new Date(start);
      
      while (current <= now) {
        history.push({
          id: `${plan.id}-${current.getTime()}`,
          date: current.toLocaleDateString(),
          amount: plan.amount
        });
        current = new Date(current.setMonth(current.getMonth() + 1));
      }
    });
    // Sort desc
    setBillingHistory(history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
  }, [plans]);

  const handleStripeClick = () => {
    window.open(STRIPE_LINK, '_blank');
    setTimeout(() => setShowTrackModal(true), 2000); // Prompt user to track after opening
  };

  const handleConfirmSubscription = () => {
    const newPlan: RecurringDonation = {
      id: Math.random().toString(36).substr(2, 9),
      amount: stripeAmount,
      frequency: 'monthly',
      currency: 'USDM', // Tracking as USDM for internal logic, effectively USD via Stripe
      charity: "UnionCoin Foundation (Stripe)",
      startDate: new Date().toLocaleDateString(),
      nextDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
      active: true
    };
    onAddPlan(newPlan);
    setShowTrackModal(false);
  };

  // Math for Stripe Section
  const unionCoinReward = stripeAmount * 1_000_000;
  // Estimate: $1 per item provided
  const itemsProvided = Math.floor(stripeAmount);

  return (
    <div className="space-y-4 pb-10">
      <Hero eyebrow={<><Globe className="w-3 h-3" /> Global relief initiative</>}
        title={<>Monthly <span className="gradient-text">Impact</span></>}
        subtitle="Join the vanguard of recurring donors. Your monthly pledge provides consistent essentials to children in need while building your UnionCoin legacy."
        right={<div className="w-20 h-20 rounded-3xl bg-brand grid place-items-center text-white" style={{ boxShadow: '0 0 40px -8px var(--primary-glow)' }}><CreditCard className="w-9 h-9" /></div>} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[['Monthly pledged', `$${monthlyTotal}`, <TrendingUp key="a" className="w-3.5 h-3.5" />], ['Next bill', countdown, <CalendarCheck key="b" className="w-3.5 h-3.5" />], ['Active plans', plans.length, <Infinity key="c" className="w-3.5 h-3.5" />], ['Receipts', billingHistory.length, <Receipt key="d" className="w-3.5 h-3.5" />]].map(([k, v, i]) => (
          <div key={k as string} className="surface hairline px-4 py-3">
            <div className="flex items-center justify-between text-zinc-500"><span className="text-[10px] tracking-[0.14em] uppercase font-bold">{k}</span><span className="text-primary">{i}</span></div>
            <div className="text-lg font-semibold text-white mt-1" style={MONO}>{v}</div>
          </div>
        ))}
      </div>

      <Panel title="Pledge calculator" icon={<Sparkles className="w-4 h-4 text-primary" />} meta="Stripe monthly">
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-8">
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline gap-2 text-white"><span className="text-5xl font-extrabold tracking-tight gradient-text" style={MONO}>${stripeAmount}</span><span className="text-lg text-zinc-500 font-bold">USD / month</span></div>
            <input type="range" min="1" max="999" value={stripeAmount} onChange={(e) => setStripeAmount(Number(e.target.value))} className="w-full accent-[var(--primary-color)]" />
            <div className="grid grid-cols-4 gap-2">
              {[1, 10, 50, 100].map((v) => (
                <button key={v} onClick={() => setStripeAmount(v)} className={`py-2 rounded-xl text-sm font-bold border transition-all ${stripeAmount === v ? 'text-white border-primary bg-primary/15' : 'text-zinc-400 border-white/10 bg-white/[0.03] hover:text-white'}`} style={MONO}>${v}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3"><Package className="w-5 h-5 text-emerald-400 mb-2" /><div className="text-2xl font-extrabold text-white" style={MONO}>{itemsProvided}</div><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-emerald-400">Child essentials / mo</div></div>
              <div className="rounded-2xl border border-primary/25 bg-primary/[0.06] p-3"><Trophy className="w-5 h-5 text-primary mb-2" /><div className={`text-2xl font-extrabold text-white transition-transform ${animateRewards ? 'scale-105' : ''}`} style={MONO}>{(unionCoinReward / 1000000).toFixed(0)}M</div><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-primary">UnionCoin reward / mo</div></div>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3 flex items-start gap-3">
              <span className="w-8 h-8 rounded-lg bg-brand grid place-items-center text-white shrink-0"><Rocket className="w-4 h-4" /></span>
              <div><p className="text-sm font-bold text-white">1M UC per $1 pledged</p><p className="text-xs text-zinc-400 mt-0.5">Each dollar provides 1 essential item for a child in need.</p></div>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
              <p className="text-xs font-bold text-white flex items-center gap-2"><AlertCircle className="w-3.5 h-3.5 text-amber-400" /> Optional: add a {cfg.native === 'LUMA' ? 'LUMA' : 'XRPL'} wallet for the bonus</p>
              <p className="text-xs text-zinc-400 mt-1">A UNION trustline must be established to receive rewards.</p>
              <a href={TRUSTLINE_LINK} target="_blank" rel="noreferrer" className="btn-ghost mt-3 w-full py-2 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2"><LinkIcon className="w-4 h-4" /> Set up trustline</a>
            </div>
            <button onClick={handleStripeClick} className="btn-primary mt-auto w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2">Start monthly plan <ArrowRight className="w-4 h-4" /></button>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Active protocols" icon={<CreditCard className="w-4 h-4 text-primary" />} meta={`${plans.length} active`}>
          {plans.length === 0 ? (
            <p className="text-sm text-zinc-500 text-center py-10">No active subscriptions detected.</p>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto custom-scrollbar">
              {plans.map((plan) => (
                <div key={plan.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-primary/15 grid place-items-center text-primary shrink-0"><Infinity className="w-5 h-5" /></span>
                    <div className="min-w-0"><p className="font-bold text-white truncate">{plan.charity}</p><p className="text-[11px] text-zinc-500">{plan.network ? `${plan.autoPay ? 'Wallet auto-pay' : 'Auto-pay off'} · ${plan.network} · next ${plan.nextDate}` : `Stripe auto · started ${plan.startDate}`}</p>{plan.lastError && <p className="text-[11px] text-amber-400">Paused: {plan.lastError}</p>}</div>
                  </div>
                  <div className="text-right shrink-0"><p className="text-xl font-extrabold text-white" style={MONO}>{plan.network ? '' : '$'}{plan.amount}</p><p className="text-[10px] text-zinc-500">{plan.network ? (plan.network === 'LUMA' ? 'LUMA' : 'XRP') + ' / month' : '/ month'}</p></div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Ledger receipts" icon={<Receipt className="w-4 h-4 text-primary" />} meta={`${billingHistory.length} receipts`}>
          {billingHistory.length === 0 ? (
            <p className="text-sm text-zinc-500 text-center py-10">Ledger empty — receipts appear once a billing cycle has run.</p>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto custom-scrollbar">
              {billingHistory.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
                  <div className="flex items-center gap-3"><span className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 grid place-items-center"><CheckCircle2 className="w-4 h-4" /></span><div><p className="text-sm font-bold text-white">Payment success</p><p className="text-[11px] text-zinc-500">{r.date}</p></div></div>
                  <p className="font-semibold text-white" style={MONO}>${r.amount}</p>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {showTrackModal && (
        <UiModal title="Confirm activation" sub="Track this plan on your dashboard" onClose={() => setShowTrackModal(false)}>
          <p className="text-sm text-zinc-400 leading-relaxed mb-5">Did you successfully start your ${stripeAmount}/mo plan on Stripe? Confirming adds this subscription to your local dashboard for tracking.</p>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setShowTrackModal(false)} className="btn-ghost py-3 rounded-xl font-bold">Cancel</button>
            <button onClick={handleConfirmSubscription} className="btn-primary py-3 rounded-xl font-extrabold">Yes, track it</button>
          </div>
        </UiModal>
      )}
    </div>
  );
};

export default RecurringDonations;
