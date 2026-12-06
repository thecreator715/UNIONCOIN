import React, { useEffect, useState } from 'react';
import {
  Activity, ArrowLeftRight, Clock, Cpu, Fuel, Gauge, Hammer, Hash, Infinity as InfinityIcon, Layers, Radio, RefreshCcw,
  Server, ShieldCheck, Users, Wallet, Zap, ExternalLink,
} from 'lucide-react';
import { useChain } from '../chain/ChainContext';
import { BRIDGE_LANES, CHAINS, DEFAULT_LUMA_ENDPOINT, LUMA_GENESIS_WALLET, LUMA_TOKENS } from '../chain/config';
import { CopyField, PageHeader, SectionTitle, StatCard, StatusDot, fmtUptime } from '../components/ui';

/** Heartbeat hero: rings pulse on every real ledger close from the node. */
const LedgerPulse: React.FC = () => {
  const { subscribeLedger } = useChain();
  const [pulses, setPulses] = useState<number[]>([]);
  useEffect(() => subscribeLedger(() => {
    const id = Date.now();
    setPulses((p) => [...p.slice(-3), id]);
    setTimeout(() => setPulses((p) => p.filter((x) => x !== id)), 1900);
  }), [subscribeLedger]);
  return (
    <div className="relative w-full h-full flex items-center justify-center" aria-hidden>
      <div className="absolute w-[78%] aspect-square rounded-full blur-3xl opacity-40" style={{ background: 'var(--primary-gradient)' }} />
      {[1, 0.78, 0.56].map((s, i) => (
        <div key={i} className="absolute aspect-square rounded-full border"
          style={{ width: `${s * 88}%`, borderColor: `rgb(var(--${i % 2 ? 'accent' : 'primary'}-rgb) / ${0.34 - i * 0.07})`, animation: `spin ${26 + i * 12}s linear infinite ${i % 2 ? 'reverse' : ''}` }}>
          <span className="absolute -top-1.5 left-1/2 w-3 h-3 rounded-full" style={{ background: 'var(--primary-color)', boxShadow: '0 0 14px var(--primary-color)' }} />
        </div>
      ))}
      {pulses.map((id) => (
        <span key={id} className="absolute w-40 h-40 rounded-full border-2" style={{ borderColor: 'var(--accent-color)', animation: 'ledgerRing 1.9s ease-out forwards' }} />
      ))}
      <div className="relative w-28 h-28 rounded-[2rem] flex items-center justify-center border border-white/20 beat" style={{ background: 'var(--primary-gradient)', boxShadow: '0 0 60px var(--primary-glow)' }}>
        <InfinityIcon className="w-14 h-14 text-white" strokeWidth={2.4} />
      </div>
      <style>{`@keyframes ledgerRing{0%{transform:scale(.7);opacity:.9}100%{transform:scale(2.6);opacity:0}}`}</style>
    </div>
  );
};

const LumaNetworkPage: React.FC = () => {
  const { stats, network, setNetwork, lumaEndpoint, setLumaEndpoint, reconnect } = useChain();
  const [, tick] = useState(0);
  const [draft, setDraft] = useState(lumaEndpoint);
  useEffect(() => setDraft(lumaEndpoint), [lumaEndpoint]);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i); }, []);

  const x = network === 'LUMA' ? stats : null;
  const ago = x?.lastCloseAt ? Math.max(0, Math.round((Date.now() - x.lastCloseAt) / 1000)) : null;
  const n = (v: number | null | undefined, d = 0) => (v == null ? '—' : v.toLocaleString(undefined, { maximumFractionDigits: d }));
  const useEndpoint = () => { const v = draft.trim(); if (/^wss?:\/\/.+/.test(v)) setLumaEndpoint(v); };

  const sample = `// JSON-RPC over WebSocket — same commands as rippled
const ws = new WebSocket("${lumaEndpoint}");
ws.onopen = () => ws.send(JSON.stringify({ id: 1, command: "server_info" }));
ws.onmessage = (e) => console.log(JSON.parse(e.data).result.info);`;

  return (
    <div data-keep-chain className="space-y-14 pb-24">
      <section className="grid lg:grid-cols-[1.25fr_1fr] gap-10 items-center">
        <PageHeader
          eyebrow={<><Zap size={12} /> A product by BONSAI</>}
          title={<>UnionCoin on the <span className="gradient-text">LUMA</span> Network</>}
          subtitle="An XRPL-protocol chain with its own native token, three-to-five second ledgers and minimal fees. Give, bridge and build with UNION — alongside the XRP Ledger."
          actions={<>
            {network !== 'LUMA'
              ? <button onClick={() => setNetwork('LUMA')} className="btn-primary cursor-pointer"><Zap size={15} /> Switch app to LUMA</button>
              : <a href={CHAINS.LUMA.walletUrl} target="_blank" rel="noreferrer" className="btn-primary"><Wallet size={15} /> Open Starsky wallet</a>}
            <a href={CHAINS.LUMA.explorer} target="_blank" rel="noreferrer" className="btn-ghost"><Radio size={15} /> LUMA Scan <ExternalLink size={13} /></a>
          </>}
        />
        <div className="relative h-[320px] sm:h-[400px] rise rise-2"><LedgerPulse /></div>
      </section>

      <section className="rise rise-2 space-y-4">
        <SectionTitle kicker="Live from the node" icon={<Activity size={14} />} title="Ledger status"
          right={
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-300">
                <StatusDot state={x ? x.status : 'connecting'} />
                {network !== 'LUMA' ? 'Switch to LUMA to connect' : x?.status === 'online' ? 'Connected' : x?.status === 'offline' ? 'Node unreachable' : 'Connecting…'}
              </div>
              <button onClick={reconnect} aria-label="Reconnect" className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"><RefreshCcw size={14} /></button>
            </div>
          } />
        {network !== 'LUMA' ? (
          <div className="surface p-8 text-center">
            <p className="text-zinc-400 text-sm mb-5">Live LUMA ledger data streams in when the app is on the LUMA network. No placeholder numbers are shown.</p>
            <button onClick={() => setNetwork('LUMA')} className="btn-primary cursor-pointer"><Zap size={15} /> Connect to LUMA</button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Validated ledger" value={x?.ledgerIndex != null ? `#${n(x.ledgerIndex)}` : '—'} hint={ago != null ? `closed ${ago}s ago` : 'waiting for the next close'} icon={<Hash size={16} />} />
              <StatCard label="Avg close time" value={x?.avgCloseSeconds != null ? `${x.avgCloseSeconds.toFixed(1)}s` : '—'} hint="measured from the live stream" icon={<Clock size={16} />} />
              <StatCard label="Base fee" value={x?.baseFee != null ? `${x.baseFee} LUMA` : '—'} hint="per transaction" icon={<Fuel size={16} />} />
              <StatCard label="Account reserve" value={x?.reserveBase != null ? `${x.reserveBase} LUMA` : '—'} hint={x?.reserveInc != null ? `+${x.reserveInc} per object` : undefined} icon={<ShieldCheck size={16} />} />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard label="Server state" value={x?.serverState ?? '—'} icon={<Cpu size={16} />} />
              <StatCard label="Peers" value={x?.peers != null ? n(x.peers) : '—'} icon={<Users size={16} />} />
              <StatCard label="Uptime" value={fmtUptime(x?.uptime ?? null)} icon={<Activity size={16} />} />
              <StatCard label="Latency" value={x?.latencyMs != null ? `${x.latencyMs} ms` : '—'} hint={x?.build ? `build ${x.build}` : undefined} icon={<Gauge size={16} />} />
            </div>
            {x?.status === 'offline' && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-[13px] px-5 py-4 leading-relaxed">
                Couldn't reach <span className="mono">{x.endpoint}</span>. The node may be asleep or the tunnel is down — the app keeps retrying automatically and rotates through the fallback nodes. You can point it at another node below.
              </div>
            )}
          </>
        )}
      </section>

      <section className="rise rise-3">
        <SectionTitle kicker="Protocol" icon={<Layers size={14} />} title="Network at a glance" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Native token" value="LUMA" hint="Genesis supply 10,000,000,000" icon={<Zap size={16} />} />
          <StatCard label="Ledger close" value="3–5 seconds" hint="Minimal fees" icon={<Clock size={16} />} />
          <StatCard label="Networks" value="Mainnet + Testnet" hint="IDs 4242 · 4243" icon={<Layers size={16} />} />
          <StatCard label="Addresses" value="L-prefixed" hint="Own address format" icon={<Wallet size={16} />} />
        </div>
      </section>

      <section className="rise rise-3">
        <SectionTitle kicker="Mainnet issuers" icon={<Layers size={14} />} title="Tokens on LUMA" />
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {LUMA_TOKENS.map((t) => (
            <div key={t.symbol} className={`surface hairline surface-hover p-5 space-y-4 ${t.symbol === 'UNION' ? 'ring-1 ring-primary/50' : ''}`}>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-black text-[10px] tracking-wider" style={{ background: 'var(--primary-gradient)' }}>{t.symbol.slice(0, 4)}</div>
                <div className="min-w-0">
                  <div className="font-extrabold text-white leading-tight flex items-center gap-2">{t.name}{t.symbol === 'UNION' && <span className="text-[9px] px-1.5 py-0.5 rounded-full border border-primary/40 text-primary tracking-widest">FEATURED</span>}</div>
                  <div className="text-[11px] text-zinc-500 font-semibold">{t.supply ? `Supply ${t.supply}` : t.note}</div>
                </div>
              </div>
              {t.issuer && <CopyField label="Issuer" value={t.issuer} />}
            </div>
          ))}
          <div className="surface p-5 space-y-3 md:col-span-2 xl:col-span-1">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-zinc-500">Genesis wallet</div>
            <p className="text-[13px] text-zinc-400 leading-relaxed">Receives the full supply of every token minted on LUMA, and funds the 1 LUMA activation for new wallets.</p>
            <CopyField value={LUMA_GENESIS_WALLET} />
          </div>
        </div>
      </section>

      <section className="rise rise-4">
        <SectionTitle kicker="LUMA ⇄ XRPL" icon={<ArrowLeftRight size={14} />} title="Bridge lanes"
          right={<span className="text-[11px] text-zinc-500 font-semibold hidden sm:block">Flat 1% fee · estimate shown before every transfer</span>} />
        <div className="surface overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-x-4 px-6 py-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-zinc-500 border-b border-white/5">
            <span>LUMA</span><span /><span>XRPL</span><span className="text-right">Detail</span>
          </div>
          {BRIDGE_LANES.map((l) => (
            <div key={l.luma} className="grid grid-cols-[1fr_auto_1fr_auto] gap-x-4 items-center px-6 py-4 border-b border-white/5 last:border-0 hover:bg-white/[0.025] transition-colors">
              <span className="font-extrabold text-white">{l.luma}</span>
              <ArrowLeftRight size={14} className="text-primary" />
              <span className="font-extrabold text-zinc-200">{l.xrpl}</span>
              <span className="text-[11px] text-zinc-500 font-semibold mono text-right">{l.note}</span>
            </div>
          ))}
        </div>
        <p className="text-[12px] text-zinc-500 mt-3">Bridging is performed in Starsky and the LUMA control panel — nothing is minted on the LUMA side; moves fill from the bridge vault.</p>
      </section>

      <section className="rise rise-4">
        <SectionTitle kicker="Build" icon={<Hammer size={14} />} title="Connect a developer tool" />
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="surface p-6 space-y-4">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-zinc-500">Node endpoint</div>
            <div className="flex gap-2">
              <input value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} placeholder={DEFAULT_LUMA_ENDPOINT}
                className="flex-1 min-w-0 mono text-[13px] bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-primary/50" />
              <button onClick={useEndpoint} className="btn-primary cursor-pointer">Use</button>
            </div>
            <p className="text-[12px] text-zinc-500 leading-relaxed">Stored in this browser only. The default is the public Mainnet node ({DEFAULT_LUMA_ENDPOINT}).</p>
            <CopyField label="Active WSS" value={lumaEndpoint} />
          </div>
          <div className="surface p-0 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/5">
              <div className="flex gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-400/70" /><span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" /><span className="w-2.5 h-2.5 rounded-full bg-emerald-400/70" /></div>
              <span className="text-[10px] mono text-zinc-500">server_info.js</span>
            </div>
            <pre className="mono text-[12px] leading-relaxed text-zinc-300 p-5 overflow-x-auto">{sample}</pre>
          </div>
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-6 rise rise-4">
        <div className="surface surface-hover p-7 space-y-3">
          <Server className="text-primary" size={26} />
          <h3 className="text-xl font-extrabold text-white">Run a public node</h3>
          <p className="text-[13px] text-zinc-400 leading-relaxed">Public nodes join as supporting, non-validating nodes with recent history. Requests are approved in the control panel. Joining costs $10,000, paid to the genesis wallet in LUMA or USD.</p>
        </div>
        <div className="surface surface-hover p-7 space-y-3">
          <Hammer className="text-primary" size={26} />
          <h3 className="text-xl font-extrabold text-white">Chain Builder <span className="ml-2 align-middle text-[10px] px-2 py-0.5 rounded-full border border-primary/40 text-primary font-extrabold tracking-widest">BETA</span></h3>
          <p className="text-[13px] text-zinc-400 leading-relaxed">Launch your own private XRPL-protocol network — your own token name, symbol and supply, testnet and mainnet — as a branch of LUMA with cross-chain swaps back to LUMA.</p>
        </div>
      </section>
    </div>
  );
};

export default LumaNetworkPage;
