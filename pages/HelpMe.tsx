
import React, { useState } from 'react';
import { 
  MapPin, 
  Search, 
  Hospital, 
  Home, 
  Utensils, 
  Church, 
  ShieldPlus, 
  ChevronRight, 
  Navigation,
  Globe,
  Loader2,
  AlertCircle
} from 'lucide-react';

type AidCategory = 'Hospital' | 'Shelter' | 'Food' | 'Church' | 'All';

const HelpMe: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [status, setStatus] = useState<string>("Ready to scan for nearby resources...");
  const [manualLocation, setManualLocation] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<AidCategory>('All');

  const searchAid = async (categoryOverrideText?: string) => {
    setLoading(true);
    setStatus("Initializing location protocol...");
    
    try {
      let latitude: number | undefined;
      let longitude: number | undefined;
      let promptPrefix = "";

      if (manualLocation.trim()) {
        setStatus(`Routing via manual coordinate override: ${manualLocation}...`);
        promptPrefix = `At the location "${manualLocation}", `;
      } else {
        setStatus("Acquiring high-accuracy GPS fix...");
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { 
            enableHighAccuracy: true,
            timeout: 10000 
          });
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
        setStatus(`Coordinates Locked: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}.`);
      }

      const categoryTerm = categoryOverrideText || (selectedCategory === 'All' ? "Hospitals, Homeless Shelters, Food Drives, and Churches" : selectedCategory + "s");
      
      // Keyless lookup: build live Google Maps searches around the located point (or the typed place).
      // (The original called Gemini + Maps grounding with a private API key, which can't ship in a public page.)
      const terms: string[] = (categoryOverrideText || selectedCategory !== 'All')
        ? [categoryTerm]
        : ['Hospitals', 'Homeless Shelters', 'Food Drives', 'Churches'];
      const near = manualLocation.trim()
        ? manualLocation.trim()
        : (latitude !== undefined && longitude !== undefined ? `${latitude},${longitude}` : '');
      const chunks = terms.map((t) => ({
        maps: {
          title: t.replace(/s?$/, 's').replace(/ss$/, 's') + (manualLocation.trim() ? ` near ${manualLocation.trim()}` : ' near me'),
          uri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(near ? `${t} near ${near}` : t)}`,
        },
      }));
      setResults(chunks);
      setStatus(`Protocol Success: ${chunks.length} live map searches ready.`);
    } catch (error) {
      console.error(error);
      setStatus("Error: Protocol Disruption. Check location permissions or manual input.");
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryClick = (cat: AidCategory) => {
    setSelectedCategory(cat);
    searchAid(cat === 'All' ? undefined : cat + "s");
  };

  return (
    <div className="space-y-12 pb-20">
      {/* Search Header */}
      <div className="glass rounded-[2rem] p-8 lg:p-10 border border-red-500/20  hero-panel relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-red-600/10 rounded-full blur-[120px] -mr-40 -mt-40 pointer-events-none"></div>
        <div className="relative z-10 space-y-12">
           <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
              <div className="space-y-6 text-left">
                <div className="inline-flex items-center gap-3 px-6 py-2 bg-red-500/10 rounded-full border border-red-500/20 text-red-400 font-extrabold tracking-widest text-xs uppercase ">
                  <Navigation className="w-4 h-4" /> Global Crisis Uplink
                </div>
                <h2 className="text-4xl lg:text-4xl font-extrabold tracking-tight leading-none text-white">
                  Help <span className="text-red-600">Me</span>
                </h2>
                <p className="text-xl lg:text-3xl text-slate-400 font-medium leading-relaxed max-w-2xl">
                  Instant humanitarian resource mapping. Locate aid automatically or define your deployment zone manually.
                </p>
              </div>
              <div className="w-full lg:w-96 space-y-4">
                 <label className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 ml-4 ">Manual Sector Override</label>
                 <div className="relative">
                   <Globe className="absolute left-6 top-1/2 -translate-y-1/2 text-red-500 w-6 h-6 opacity-40" />
                   <input 
                     type="text" 
                     value={manualLocation}
                     onChange={(e) => setManualLocation(e.target.value)}
                     placeholder="e.g. Las Vegas, NV"
                     className="w-full bg-slate-900/80 border border-white/10 rounded-3xl py-6 pl-16 pr-8 text-lg font-bold text-white outline-none focus:ring-4 focus:ring-red-500/20 transition-all placeholder:text-slate-700"
                   />
                 </div>
              </div>
           </div>

           <div className="grid grid-cols-2 md:grid-cols-5 gap-4 lg:gap-6">
              <CategoryBtn icon={<Hospital />} label="Emergency" cat="Hospital" active={selectedCategory === 'Hospital'} onClick={() => handleCategoryClick('Hospital')} color="red" />
              <CategoryBtn icon={<Home />} label="Shelters" cat="Shelter" active={selectedCategory === 'Shelter'} onClick={() => handleCategoryClick('Shelter')} color="blue" />
              <CategoryBtn icon={<Utensils />} label="Food Aid" cat="Food" active={selectedCategory === 'Food'} onClick={() => handleCategoryClick('Food')} color="emerald" />
              <CategoryBtn icon={<Church />} label="Community" cat="Church" active={selectedCategory === 'Church'} onClick={() => handleCategoryClick('Church')} color="purple" />
              <button 
                onClick={() => searchAid()}
                disabled={loading}
                className="col-span-2 md:col-span-1 py-6 bg-white text-black font-extrabold tracking-tight text-2xl rounded-3xl  hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-4"
              >
                {loading ? <Loader2 className="w-8 h-8 animate-spin" /> : <Search className="w-8 h-8" />}
                Scan
              </button>
           </div>
           
           <div className="flex items-center gap-4 pt-4">
              <div className={`w-3 h-3 rounded-full ${loading ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'} shadow-[0_0_15px_currentColor]`}></div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 ">{status}</p>
           </div>
        </div>
      </div>

      {/* Results Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8 space-y-8">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {results.map((chunk, idx) => {
                const mapData = chunk.maps;
                if (!mapData) return null;
                return (
                  <a 
                    key={idx}
                    href={mapData.uri}
                    target="_blank"
                    rel="noreferrer"
                    className="glass rounded-[2rem] p-10 border border-white/5 hover:border-red-500/50 transition-all group flex flex-col justify-between h-full bg-gradient-to-br from-white/5 to-transparent relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <div className="space-y-6 relative z-10">
                      <div className="w-16 h-16 bg-red-600/10 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform border border-white/10 shadow-xl">
                         <MapPin className="w-8 h-8 text-red-500" />
                      </div>
                      <h4 className="text-3xl font-extrabold tracking-tight text-white group-hover:text-red-400 transition-colors leading-tight">{mapData.title}</h4>
                    </div>
                    <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-widest text-slate-500">
                       <span className="group-hover:text-white transition-colors">Route Deployment</span>
                       <ChevronRight className="w-6 h-6 group-hover:translate-x-2 transition-transform text-red-500" />
                    </div>
                  </a>
                );
              })}
           </div>

           {results.length === 0 && !loading && (
             <div className="py-32 text-center glass rounded-[2rem] border border-dashed border-white/5 opacity-30">
                <AlertCircle className="w-16 h-16 text-slate-500 mx-auto mb-6" />
                <p className="text-3xl font-extrabold tracking-tight text-white">Operational Silence</p>
                <p className="text-[10px] font-bold uppercase tracking-widest mt-2">Initialize a scan to populate local resources.</p>
             </div>
           )}
        </div>

        {/* Sidebar Info */}
        <div className="lg:col-span-4 space-y-8">
           <div className="p-8 glass rounded-[2rem] border border-white/5  space-y-8 ">
              <h4 className="text-2xl font-extrabold tracking-tight text-white">Awareness Protocol</h4>
              <p className="text-sm font-bold text-slate-500 leading-relaxed ">
                UnionCoin leverages real-time Google Maps grounding to identify verified aid points. Your privacy is protected via ephemeral search sessions.
              </p>
              <div className="space-y-4">
                 <div className="flex items-center gap-4 text-xs font-extrabold uppercase text-emerald-400">
                    <ShieldPlus className="w-5 h-5" /> Verified Nodes
                 </div>
                 <div className="flex items-center gap-4 text-xs font-extrabold uppercase text-blue-400">
                    <Navigation className="w-5 h-5" /> 1:1 GPS Sync
                 </div>
              </div>
           </div>

           <div className="p-10 glass rounded-[2rem] border border-red-500/20 bg-red-500/5 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-6 opacity-20">
                 <Hospital className="w-10 h-10 text-red-500" />
              </div>
              <h5 className="text-xl font-extrabold uppercase tracking-tight text-red-500 mb-4">Urgent Call</h5>
              <p className="text-xs font-bold text-slate-500 leading-relaxed">
                If you are in an life-threatening situation, please contact local emergency services immediately via 911 or your regional equivalent.
              </p>
           </div>
        </div>
      </div>
    </div>
  );
};

const CategoryBtn: React.FC<{ 
  icon: React.ReactNode, 
  label: string, 
  active: boolean, 
  onClick: () => void, 
  color: string,
  cat: AidCategory 
}> = ({ icon, label, active, onClick, color }) => {
  const colorMap = {
    red: 'border-red-500/30 text-red-500 bg-red-500/5',
    blue: 'border-blue-500/30 text-blue-500 bg-blue-500/5',
    emerald: 'border-emerald-500/30 text-emerald-500 bg-emerald-500/5',
    purple: 'border-purple-500/30 text-purple-500 bg-purple-500/5',
  }[color as 'red' | 'blue' | 'emerald' | 'purple'];

  return (
    <button 
      onClick={onClick}
      className={`p-6 rounded-3xl border transition-all flex flex-col items-center gap-3 group relative overflow-hidden ${
        active ? `scale-105  bg-white/10 ${colorMap.split(' ')[0]} ${colorMap.split(' ')[1]}` : 'bg-slate-900/40 border-white/5 text-slate-500 hover:bg-white/5'
      }`}
    >
       <div className={`${active ? colorMap.split(' ')[1] : 'group-hover:text-white'} transition-colors`}>
          {React.cloneElement(icon as React.ReactElement, { className: 'w-10 h-10' })}
       </div>
       <span className="text-[10px] font-extrabold uppercase tracking-widest leading-none">{label}</span>
    </button>
  );
};

export default HelpMe;
