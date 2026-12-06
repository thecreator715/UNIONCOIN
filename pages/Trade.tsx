import { useChain } from '../chain/ChainContext';

import React, { useState } from 'react';
import { 
  ArrowLeftRight, 
  Grid, 
  List, 
  Infinity, 
  TrendingUp, 
  ExternalLink, 
  Zap, 
  Heart, 
  Globe, 
  ShieldCheck,
  Search,
  Filter,
  Wallet,
  Settings,
  ChevronRight
} from 'lucide-react';

interface TradePair {
  base: string;
  quote: string;
  price: string;
  volume: string;
  id: string;
  color: string;
}

const XRPL_PAIRS: TradePair[] = [
  { id: 'uc-xrp', base: 'UNIONCOIN', quote: 'XRP', price: '0.0048', volume: '1.2M', color: '#2563eb' },
  { id: 'uc-love', base: 'UNIONCOIN', quote: 'LOVE', price: '1.2500', volume: '500K', color: '#e11d48' },
  { id: 'uc-dripped', base: 'UNIONCOIN', quote: 'DRIPPED', price: '0.8500', volume: '2M', color: '#9333ea' },
  { id: 'uc-usdm', base: 'UNIONCOIN', quote: 'USDM', price: '0.0098', volume: '800K', color: '#06b6d4' },
];

// LUMA pairs: no invented prices — swaps happen in Starsky against live pools.
const LUMA_PAIRS: TradePair[] = [
  { id: 'union-luma', base: 'UNION', quote: 'LUMA', price: '—', volume: '—', color: '#a855f7' },
  { id: 'union-usd', base: 'UNION', quote: 'USD', price: '—', volume: '—', color: '#06b6d4' },
  { id: 'union-love', base: 'UNION', quote: 'LOVE', price: '—', volume: '—', color: '#e11d48' },
  { id: 'union-bonsai', base: 'UNION', quote: 'BONSAI', price: '—', volume: '—', color: '#16a34a' },
];

const Trade: React.FC = () => {
  const { cfg, isLuma } = useChain();
  const TRADE_PAIRS = isLuma ? LUMA_PAIRS : XRPL_PAIRS;
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');

  const filteredPairs = TRADE_PAIRS.filter(p => 
    p.base.toLowerCase().includes(search.toLowerCase()) || 
    p.quote.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-12 pb-20">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-[2rem] p-10 lg:p-10 hero-panel text-white  border border-white/10 group">
        <div className="absolute top-0 right-0 w-[50rem] h-[50rem] bg-blue-500/10 rounded-full blur-[100px] -mr-40 -mt-40 pointer-events-none"></div>
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-center gap-12 text-left">
          <div className="space-y-6 max-w-2xl">
            <div className="inline-flex items-center gap-3 px-6 py-2 bg-white/10 rounded-full border border-white/10 backdrop-blur-md text-blue-200 font-extrabold tracking-widest text-xs uppercase ">
              <ShieldCheck className="w-4 h-4" /> SECURE XRPL LIQUIDITY
            </div>
            <h2 className="text-5xl lg:text-5xl font-extrabold tracking-tight leading-none text-white">Trade &<br/><span className="text-blue-500">Swap</span> Hub</h2>
            <p className="text-xl text-zinc-400 font-medium leading-relaxed">
              Decentralized exchange terminal. Secure your UnionCoin assets and manage liquidity directly on the XRP Ledger.
            </p>
          </div>
          <div className="p-8 glass rounded-[2rem] border border-white/20   transition-transform duration-700  hidden lg:block">
             <ArrowLeftRight className="w-32 h-32 text-blue-400 drop-shadow-[0_0_40px_rgba(96,165,250,0.5)]" />
          </div>
        </div>
      </div>

      {/* Wallet Setup Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <a 
          href={cfg.walletUrl} 
          target="_blank" 
          rel="noreferrer"
          className="glass rounded-[2rem] p-10 border border-blue-500/30 flex items-center justify-between hover:bg-blue-600/10 transition-all group"
        >
          <div className="flex items-center gap-6">
            <div className="p-5 bg-white rounded-3xl ">
              <Wallet className="w-10 h-10 text-blue-600" />
            </div>
            <div className="text-left">
              <h4 className="text-2xl font-extrabold tracking-tight text-white">Setup {cfg.walletLabel} Wallet</h4>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Link: {cfg.walletUrl.replace("https://","")}</p>
            </div>
          </div>
          <ExternalLink className="w-8 h-8 text-blue-500 group-hover:translate-x-2 transition-transform" />
        </a>

        <button className="glass rounded-[2rem] p-10 border border-emerald-500/30 flex items-center justify-between hover:bg-emerald-600/10 transition-all group">
          <div className="flex items-center gap-6">
            <div className="p-5 bg-emerald-500 rounded-3xl ">
              <Settings className="w-10 h-10 text-white" />
            </div>
            <div className="text-left">
              <h4 className="text-2xl font-extrabold tracking-tight text-white">Setup Trustline</h4>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Authorize UnionCoin Assets</p>
            </div>
          </div>
          <ChevronRight className="w-8 h-8 text-emerald-500 group-hover:translate-x-2 transition-transform" />
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row gap-6 items-center justify-between p-4 glass rounded-[2rem] border border-white/5 ">
         <div className="relative w-full md:w-96">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search pairs..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900/60 border border-white/10 rounded-[2rem] py-5 pl-14 pr-6 font-bold text-white outline-none focus:ring-4 focus:ring-blue-500/20 transition-all"
            />
         </div>
         <div className="flex items-center gap-4">
            <div className="flex bg-slate-900/80 p-1.5 rounded-[1.5rem] border border-white/5">
               <button 
                 onClick={() => setViewMode('grid')}
                 className={`p-3 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-blue-600 text-white shadow-xl' : 'text-slate-500 hover:text-white'}`}
               >
                 <Grid className="w-6 h-6" />
               </button>
               <button 
                 onClick={() => setViewMode('list')}
                 className={`p-3 rounded-xl transition-all ${viewMode === 'list' ? 'bg-blue-600 text-white shadow-xl' : 'text-slate-500 hover:text-white'}`}
               >
                 <List className="w-6 h-6" />
               </button>
            </div>
            <button className="flex items-center gap-3 px-8 py-4 glass rounded-[1.5rem] border border-white/10 text-xs font-extrabold uppercase tracking-widest text-white hover:bg-white/5">
               <Filter className="w-4 h-4" /> Filter
            </button>
         </div>
      </div>

      {/* Pairs Display */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
           {filteredPairs.map(pair => (
             <div key={pair.id} className="glass rounded-[2rem] p-10 border border-white/5  flex flex-col justify-between h-auto min-h-[300px] group relative overflow-hidden hover:border-blue-500/40 transition-all">
                <div className={`absolute -right-20 -top-20 w-64 h-64 rounded-full blur-[80px] opacity-10 group-hover:opacity-20 transition-opacity`} style={{ backgroundColor: pair.color }}></div>
                
                <div className="relative z-10 space-y-8 text-left">
                  <div className="flex justify-between items-start">
                     <div className="flex -space-x-4">
                        <div className="w-16 h-16 bg-brand rounded-2xl flex items-center justify-center text-white border-2 border-[#020617] shadow-xl">
                          <Infinity className="w-8 h-8" />
                        </div>
                        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center text-white border-2 border-[#020617] shadow-xl">
                          {pair.quote === 'XRP' || pair.quote === 'LUMA' ? <Zap className="w-8 h-8 text-blue-400" /> : pair.quote === 'LOVE' ? <Heart className="w-8 h-8 text-rose-500" /> : <Globe className="w-8 h-8 text-slate-400" />}
                        </div>
                     </div>
                  </div>

                  <div className="space-y-1">
                     <h4 className="text-3xl font-extrabold tracking-tight text-white">{pair.base}/{pair.quote}</h4>
                     <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Global Liquid Pair</p>
                  </div>
                </div>

                <div className="relative z-10 flex gap-4 mt-8">
                   <button className="flex-1 py-5 bg-white text-blue-950 font-extrabold uppercase tracking-tight text-xl rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all">
                      Swap
                   </button>
                   <button className="p-5 glass border border-white/10 rounded-2xl hover:bg-white/5 text-white transition-all">
                      <TrendingUp className="w-6 h-6" />
                   </button>
                </div>
             </div>
           ))}
        </div>
      ) : (
        <div className="glass rounded-[2rem] border border-white/5  overflow-hidden ">
           <table className="w-full text-left border-collapse">
              <thead>
                 <tr className="border-b border-white/5 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                    <th className="p-10">Pair</th>
                    <th className="p-10 text-right">Action</th>
                 </tr>
              </thead>
              <tbody className="text-white">
                 {filteredPairs.map(pair => (
                   <tr key={pair.id} className="border-b border-white/5 hover:bg-white/5 transition-colors group">
                      <td className="p-10">
                         <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center">
                               <Infinity className="w-5 h-5 text-blue-400" />
                            </div>
                            <span className="text-2xl font-extrabold tracking-tight">{pair.base}/{pair.quote}</span>
                         </div>
                      </td>
                      <td className="p-10">
                         <div className="flex items-center justify-end gap-4">
                            <button className="px-8 py-3 bg-blue-600 text-white font-extrabold uppercase tracking-tight rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all">
                               Swap Now
                            </button>
                            <ExternalLink className="w-5 h-5 text-slate-600 group-hover:text-white transition-colors cursor-pointer" />
                         </div>
                      </td>
                   </tr>
                 ))}
              </tbody>
           </table>
        </div>
      )}
    </div>
  );
};

export default Trade;
