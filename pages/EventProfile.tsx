
import React, { useState } from 'react';
import { 
  Infinity, 
  MapPin, 
  Target, 
  Calendar, 
  User, 
  Globe, 
  Share2, 
  Heart,
  DollarSign,
  Send,
  Zap,
  ShieldCheck,
  Clock,
  ExternalLink
} from 'lucide-react';
import { CharityEvent, Donation } from '../types';

interface Props {
  event?: CharityEvent;
  onDonate: (donation: Donation) => void;
}

const EventProfile: React.FC<Props> = ({ event, onDonate }) => {
  const [selectedMethod, setSelectedMethod] = useState<'PayPal' | 'XRP' | 'UnionCoin' | 'LOVE' | 'USDM'>('PayPal');
  const [amount, setAmount] = useState<number>(100);

  if (!event) return (
    <div className="p-24 text-center glass rounded-[2rem] border border-dashed border-white/10 max-w-4xl mx-auto my-20">
       <Infinity className="w-24 h-24 text-blue-500 mx-auto mb-8 opacity-20" />
       <p className="text-3xl font-extrabold tracking-tight text-white opacity-20">Mission Hub Desynchronized</p>
    </div>
  );

  const handleDonate = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Log internally for tracking
    onDonate({
      id: Date.now().toString(),
      amount: amount,
      currency: selectedMethod,
      charity: event.title,
      date: new Date().toLocaleDateString()
    });

    if (selectedMethod === 'PayPal') {
      const missionControlEmail = "divercityrecords@gmail.com";
      const paypalUrl = `https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=${encodeURIComponent(missionControlEmail)}&amount=${amount}&currency_code=USD&item_name=Impact%20Deployment:%20${encodeURIComponent(event.title)}`;
      window.open(paypalUrl, '_blank');
      alert(`Initiating direct PayPal deployment to Mission Control (divercityrecords@gmail.com).`);
    } else {
      alert(`Success! Contribution of ${amount} ${selectedMethod} authorized for ${event.title}.`);
    }
  };

  const handleShareOnX = () => {
    const text = encodeURIComponent(`Mobilizing impact for ${event.title}! Join me in supporting this mission on the #XRPL via Union-Coin.com @UnionCoin`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
  };

  // Ensure default method is within accepted methods
  React.useEffect(() => {
    if (event.acceptedMethods.length > 0 && !event.acceptedMethods.includes(selectedMethod as any)) {
      setSelectedMethod(event.acceptedMethods[0] as any);
    }
  }, [event.id]);

  return (
    <div className="space-y-12 pb-20">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-12">
        {/* Event Info Column */}
        <div className="xl:col-span-8 space-y-12 text-left">
          {/* Cover / Title Card */}
          <div className="glass rounded-[2rem] p-8 lg:p-10 border border-white/10  hero-panel relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-1 bg-brand"></div>
             <div className="relative z-10 space-y-10">
                <div className="flex justify-between items-start">
                  <div className="w-28 h-28 bg-brand rounded-[2.2rem] flex items-center justify-center text-white ">
                     <Infinity className="w-14 h-14 drop-" />
                  </div>
                  <div className="px-6 py-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full text-xs font-extrabold uppercase tracking-widest shadow-xl">
                    {event.category}
                  </div>
                </div>
                
                <div className="space-y-6">
                  <h2 className="text-5xl lg:text-5xl font-extrabold tracking-tight leading-none text-white">{event.title}</h2>
                  <div className="flex flex-wrap gap-x-10 gap-y-4 text-sm font-bold uppercase tracking-widest text-slate-500 ">
                     <span className="flex items-center gap-2.5 text-blue-400"><MapPin className="w-4 h-4" /> {event.location}</span>
                     <span className="flex items-center gap-2.5"><User className="w-4 h-4" /> Agent: {event.creator}</span>
                     <span className="flex items-center gap-2.5"><Calendar className="w-4 h-4" /> Initiated: {event.createdAt}</span>
                     {event.endDate && <span className="flex items-center gap-2.5 text-amber-500"><Clock className="w-4 h-4" /> Deadline: {event.endDate}</span>}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                   {event.tags.map(tag => (
                     <span key={tag} className="px-4 py-1.5 bg-white/5 border border-white/10 rounded-xl text-[10px] font-extrabold uppercase text-slate-400 tracking-tight">
                       #{tag}
                     </span>
                   ))}
                </div>

                <div className="flex gap-4 pt-4">
                   {/* Refined Share button to match User request visual */}
                   <button 
                    onClick={handleShareOnX}
                    className="px-8 py-3.5 rounded-full bg-brand border border-white/20  flex items-center gap-4 text-xs font-extrabold uppercase tracking-tight hover:bg-blue-500 hover:scale-105 active:scale-95 transition-all text-white"
                   >
                      <Share2 className="w-5 h-5" /> SHARE MISSION
                   </button>
                   <a 
                    href={event.unionCoinLink} 
                    target="_blank" 
                    rel="noreferrer"
                    className="px-10 py-5 bg-blue-600/20 border border-blue-500/30 rounded-[1.8rem] flex items-center gap-4 text-xs font-extrabold uppercase tracking-tight hover:bg-blue-600/40 transition-all text-blue-400"
                   >
                      <Globe className="w-5 h-5" /> Official Resource Link
                   </a>
                </div>
             </div>
          </div>

          {/* Mission Briefing */}
          <div className="glass rounded-[2rem] p-8 border border-white/5  space-y-8 ">
            <h3 className="text-3xl font-extrabold tracking-tight flex items-center gap-4 text-white">
              <ShieldCheck className="w-8 h-8 text-blue-500" /> Operational Briefing
            </h3>
            <p className="text-lg text-slate-400 font-medium leading-relaxed opacity-90">
              {event.description}
            </p>
          </div>
        </div>

        {/* Donation Column */}
        <div className="xl:col-span-4 space-y-12">
           {/* Progress Tracker */}
           <div className="glass rounded-[2rem] p-10 lg:p-14 border border-white/10  bg-black relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-[100px] pointer-events-none"></div>
              <div className="relative z-10 space-y-10 text-left">
                <div className="flex items-center gap-5">
                   <div className="p-4 bg-blue-500/20 rounded-2xl border border-blue-500/30">
                      <Target className="w-8 h-8 text-blue-400" />
                   </div>
                   <div>
                      <h3 className="text-2xl font-extrabold tracking-tight leading-none text-white">Impact Progress</h3>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-2 ">Real-time Data Uplink</p>
                   </div>
                </div>

                <div className="space-y-6 text-white">
                   <div className="flex justify-between items-end">
                      <p className="text-4xl font-extrabold tracking-tight">${event.raised.toLocaleString()}</p>
                      <p className="text-sm font-extrabold uppercase tracking-widest opacity-30 text-slate-400 pb-2">of ${event.goal.toLocaleString()}</p>
                   </div>
                   <div className="h-6 w-full bg-slate-900 rounded-full overflow-hidden border border-white/10 p-1.5 shadow-inner">
                      <div 
                        className="h-full rounded-full bg-brand  transition-all duration-[1.5s] ease-out relative"
                        style={{ width: `${Math.min((event.raised / event.goal) * 100, 100)}%` }}
                      >
                         <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                      </div>
                   </div>
                   <div className="flex justify-between items-center text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                      <span className="text-blue-400">{Math.floor((event.raised / event.goal) * 100)}% Fulfilled</span>
                      <span>Verified: Optimal</span>
                   </div>
                </div>
              </div>
           </div>

           {/* Direct Impact Card */}
           <div className="glass rounded-[2rem] p-10 lg:p-14 border border-blue-500/40  relative overflow-hidden bg-[#040406]">
              <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-[100px] -mr-40 -mt-40 pointer-events-none"></div>
              <h3 className="text-3xl font-extrabold tracking-tight mb-10 text-white text-left">Deploy Impact</h3>

              <form onSubmit={handleDonate} className="space-y-10 relative z-10 text-left">
                 <div className="space-y-4">
                    <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 ml-4 ">Authorized Token System</label>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                       {event.acceptedMethods.map((m) => (
                         <button 
                           key={m}
                           type="button"
                           onClick={() => setSelectedMethod(m as any)}
                           className={`p-4 rounded-2xl font-extrabold uppercase tracking-tight transition-all border flex flex-col items-center gap-3 ${
                             selectedMethod === m ? 'bg-blue-600 border-white text-white shadow-xl scale-105' : 'bg-white/5 border-white/5 text-slate-600 hover:bg-white/10 hover:text-slate-300'
                           }`}
                         >
                           {m === 'PayPal' && <Send className="w-5 h-5" />}
                           {m === 'XRP' && <Zap className="w-5 h-5" />}
                           {m === 'UnionCoin' && <Infinity className="w-5 h-5" />}
                           {m === 'LOVE' && <Heart className="w-5 h-5" />}
                           {m === 'USDM' && <DollarSign className="w-5 h-5" />}
                           <span className="text-[9px] tracking-widest">{m}</span>
                         </button>
                       ))}
                    </div>
                 </div>

                 <div className="space-y-4">
                    <label className="text-xs font-extrabold uppercase tracking-widest text-slate-500 ml-4 ">Magnitude ($)</label>
                    <div className="relative group">
                       <DollarSign className="absolute left-8 top-1/2 -translate-y-1/2 text-blue-500 w-8 h-8" />
                       <input 
                         type="number" 
                         value={amount} 
                         onChange={(e) => setAmount(Number(e.target.value))}
                         className="w-full bg-slate-900/80 border border-white/10 rounded-3xl py-8 pl-20 pr-8 text-4xl font-extrabold tracking-tight outline-none focus:ring-4 focus:ring-blue-500/20 transition-all text-white shadow-inner"
                       />
                    </div>
                 </div>

                 <div className="p-6 bg-emerald-500/5 rounded-3xl border border-emerald-500/20 flex gap-5">
                    <ShieldCheck className="w-10 h-10 text-emerald-500 shrink-0" />
                    <p className="text-[10px] font-bold text-slate-400 leading-relaxed uppercase tracking-widest">
                       PayPal deployments route directly to Mission Control (divercityrecords@gmail.com) for immediate logistics activation.
                    </p>
                 </div>

                 <button type="submit" className="w-full py-8 lg:py-10 bg-white text-blue-950 rounded-3xl font-extrabold tracking-tight text-2xl lg:text-3xl  hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-4">
                    Deploy Impact {selectedMethod === 'PayPal' && <ExternalLink className="w-8 h-8" />}
                 </button>
              </form>
           </div>
        </div>
      </div>
    </div>
  );
};

export default EventProfile;
