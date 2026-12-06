import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Wallet, KeyRound, Plus, Download, Eye, EyeOff, Copy, Trash2, RefreshCw, ExternalLink, ShieldAlert, Check } from 'lucide-react';
import * as keypairs from 'ripple-keypairs';
import { codec, decodeAccountID } from 'ripple-address-codec';
import { useChain } from '../chain/ChainContext';
import { Hero, Panel, Seg, CopyField, MONO, inputCls, labelCls } from '../components/ui';
import PoolManager from '../components/PoolManager';
import ActivityLog from '../components/ActivityLog';

type Algo = 'secp256k1' | 'ed25519';
interface Saved { seed: string; address: string; algo: Algo; label: string }

// XRPL classic addresses use prefix 0x00 ("r"); LUMA accounts use prefix 0x30 ("L") on the same alphabet.
const toAddress = (seed: string, luma: boolean) => {
  const kp = keypairs.deriveKeypair(seed);
  const classic = keypairs.deriveAddress(kp.publicKey);
  if (!luma) return classic;
  const id = decodeAccountID(classic);
  return codec.encodeChecked(new Uint8Array([0x30, ...id]));
};

const key = (n: string) => `union_wallets_${n}_v1`;
const load = (n: string): Saved[] => { try { return JSON.parse(localStorage.getItem(key(n)) || '[]'); } catch { return []; } };
const save = (n: string, v: Saved[]) => { try { localStorage.setItem(key(n), JSON.stringify(v)); } catch {} };

const WalletPage: React.FC = () => {
  const { network, cfg, isLuma, stats, request } = useChain();
  const [wallets, setWallets] = useState<Saved[]>(() => load(network));
  const [active, setActive] = useState(0);
  const [mode, setMode] = useState<'generate' | 'import'>('generate');
  const [algo, setAlgo] = useState<Algo>('secp256k1');
  const [seedIn, setSeedIn] = useState('');
  const [err, setErr] = useState('');
  const [reveal, setReveal] = useState(false);
  const [bal, setBal] = useState<{ native: number | null; union: number | null; state: string }>({ native: null, union: null, state: 'idle' });

  useEffect(() => { setWallets(load(network)); setActive(0); setReveal(false); setErr(''); }, [network]);
  const w = wallets[active];

  const persist = (next: Saved[], idx: number) => { setWallets(next); save(network, next); setActive(idx); };

  const add = (seed: string, a: Algo) => {
    const address = toAddress(seed, isLuma);
    if (wallets.some((x) => x.address === address)) { setErr('That wallet is already saved here.'); return; }
    persist([...wallets, { seed, address, algo: a, label: `${cfg.name} wallet ${wallets.length + 1}` }], wallets.length);
    setErr(''); setSeedIn('');
  };
  const generate = () => { try { add(keypairs.generateSeed({ algorithm: algo === 'ed25519' ? 'ed25519' : 'ecdsa-secp256k1' }), algo); } catch (e: any) { setErr(e?.message || 'Could not generate'); } };
  const doImport = () => {
    const s = seedIn.trim();
    try {
      if (!s.startsWith('s')) throw new Error('Family seeds start with "s".');
      add(s, s.startsWith('sEd') ? 'ed25519' : 'secp256k1');
    } catch (e: any) { setErr(e?.message || 'Invalid seed'); }
  };
  const remove = () => {
    if (!w || !window.confirm('Remove this wallet from this browser? Make sure the seed is backed up.')) return;
    const next = wallets.filter((_, i) => i !== active);
    persist(next, 0);
  };

  useEffect(() => { if (w) { try { localStorage.setItem(`union_wallet_active_${network}`, w.address); } catch {} } }, [w, network]);

  const refresh = useCallback(async () => {
    if (!w) return;
    if (stats.status !== 'online') { setBal({ native: null, union: null, state: 'offline' }); return; }
    setBal((b) => ({ ...b, state: 'loading' }));
    try {
      const info = await request('account_info', { account: w.address, ledger_index: 'validated' });
      const native = Number(info?.account_data?.Balance) / 1e6;
      let union: number | null = 0;
      try {
        const lines = await request('account_lines', { account: w.address, peer: cfg.unionIssuer });
        const hit = (lines?.lines || []).find((l: any) => cfg.unionCodes.includes(l.currency));
        union = hit ? Number(hit.balance) : 0;
      } catch { union = null; }
      setBal({ native, union, state: 'ok' });
    } catch (e: any) {
      setBal({ native: null, union: null, state: /actNotFound|not found/i.test(String(e?.message)) ? 'inactive' : 'error' });
    }
  }, [w, stats.status, request, cfg]);
  useEffect(() => { refresh(); }, [refresh]);

  const exportFile = () => {
    if (!w) return;
    const txt = `${cfg.name} wallet\nAddress: ${w.address}\nSeed: ${w.seed}\nNetwork: ${cfg.name}\nKEEP THIS FILE PRIVATE.\n`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
    a.download = `${cfg.name.replace(/\W+/g, '_')}_wallet_${w.address.slice(0, 6)}.txt`;
    a.click();
  };

  const fmt = (n: number | null, d = 4) => (n == null ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: d }));
  const stateText = useMemo(() => ({ idle: 'Ready', loading: 'Loading', ok: 'Live', offline: 'Node offline', inactive: 'Not activated', error: 'Error' } as any)[bal.state], [bal.state]);
  const reserve = stats.reserveBase ?? 1;

  return (
    <div className="space-y-4 pb-10">
      <Hero eyebrow={<><Wallet className="w-3 h-3" /> {cfg.name} wallet</>}
        title={<>Your <span className="gradient-text">{isLuma ? 'UNION on LUMA' : 'UnionCoin on XRPL'}</span> wallet</>}
        subtitle={`Generate a new ${cfg.name} wallet or import one from a family seed. Keys are created and stored only in this browser — nothing is sent to a server.`}
        right={<div className="text-right"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">Saved wallets</div><div className="text-4xl font-extrabold gradient-text" style={MONO}>{wallets.length}</div></div>} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Add wallet" icon={<KeyRound className="w-4 h-4 text-primary" />} meta={cfg.name} className="lg:col-span-1">
          <div className="space-y-4">
            <Seg options={[{ id: 'generate', label: 'Generate' }, { id: 'import', label: 'Import seed' }]} value={mode} onChange={(v: any) => { setMode(v); setErr(''); }} />
            {mode === 'generate' ? (
              <>
                <div><label className={labelCls}>Key type</label>
                  <Seg options={[{ id: 'secp256k1', label: 'secp256k1' }, { id: 'ed25519', label: 'ed25519' }]} value={algo} onChange={(v: any) => setAlgo(v)} /></div>
                <button onClick={generate} className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2"><Plus className="w-4 h-4" /> Generate wallet</button>
              </>
            ) : (
              <>
                <div><label className={labelCls}>Family seed</label>
                  <input value={seedIn} onChange={(e) => setSeedIn(e.target.value)} type="password" autoComplete="off" spellCheck={false} placeholder="sXXXXXXXXXXXXXXXXXXXXXXXXXXXX" className={inputCls} style={MONO} /></div>
                <button onClick={doImport} disabled={!seedIn.trim()} className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40"><Download className="w-4 h-4" /> Import wallet</button>
              </>
            )}
            {err && <p className="text-xs text-rose-400">{err}</p>}
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3 flex gap-2 text-xs text-zinc-400">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>Back up your seed. Anyone with it controls the wallet, and clearing browser data removes it from here. A new account needs {reserve} {cfg.native} to activate.</span>
            </div>
          </div>
        </Panel>

        <div className="lg:col-span-2 space-y-4">
          {!w ? (
            <Panel title="No wallet yet" icon={<Wallet className="w-4 h-4 text-primary" />}>
              <p className="text-sm text-zinc-500 text-center py-12">Generate or import a {cfg.name} wallet to see balances and addresses here.</p>
            </Panel>
          ) : (
            <>
              <Panel title={w.label} icon={<Wallet className="w-4 h-4 text-primary" />} meta={stateText}>
                {wallets.length > 1 && (
                  <div className="flex gap-2 flex-wrap mb-4">{wallets.map((x, i) => (
                    <button key={x.address} onClick={() => { setActive(i); setReveal(false); }} className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${i === active ? 'text-white border-primary bg-primary/15' : 'text-zinc-400 border-white/10'}`} style={MONO}>{x.address.slice(0, 5)}…{x.address.slice(-4)}</button>))}</div>
                )}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-4"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">{cfg.native}</div><div className="text-2xl font-extrabold text-white mt-1" style={MONO}>{fmt(bal.native)}</div></div>
                  <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-4"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">{isLuma ? 'UNION' : 'UnionCoin'}</div><div className="text-2xl font-extrabold gradient-text mt-1" style={MONO}>{fmt(bal.union, 2)}</div></div>
                </div>
                {bal.state === 'inactive' && <p className="text-xs text-amber-400 mb-3">Not activated yet — send at least {reserve} {cfg.native} to this address.</p>}
                <label className={labelCls}>{cfg.name} address</label>
                <CopyField value={w.address} />
                <div className="mt-4">
                  <label className={labelCls}>Family seed</label>
                  <div className="flex gap-2">
                    <div className={`${inputCls} flex-1 overflow-hidden text-ellipsis`} style={MONO}>{reveal ? w.seed : '•'.repeat(29)}</div>
                    <button onClick={() => setReveal(!reveal)} className="btn-ghost px-3 rounded-xl" title="Show / hide">{reveal ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                    {reveal && <button onClick={() => navigator.clipboard?.writeText(w.seed)} className="btn-ghost px-3 rounded-xl" title="Copy seed"><Copy className="w-4 h-4" /></button>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-5">
                  <button onClick={refresh} className="btn-primary px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Refresh</button>
                  <button onClick={exportFile} className="btn-ghost px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><Download className="w-4 h-4" /> Export</button>
                  <a href={`${cfg.explorer}/${isLuma ? 'account' : 'account'}/${w.address}`} target="_blank" rel="noreferrer" className="btn-ghost px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2"><ExternalLink className="w-4 h-4" /> {cfg.explorerLabel}</a>
                  <button onClick={remove} className="ml-auto px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2 text-rose-400 border border-rose-500/25 hover:bg-rose-500/10"><Trash2 className="w-4 h-4" /> Remove</button>
                </div>
              </Panel>
              <Panel title="Receive UNION" icon={<Check className="w-4 h-4 text-primary" />} meta="Trustline">
                <p className="text-sm text-zinc-400 leading-relaxed">To hold {isLuma ? 'UNION' : 'UnionCoin'}, add a trustline to the issuer below from your wallet app, then fund the account.</p>
                <div className="mt-3"><CopyField value={cfg.unionIssuer} /></div>
              </Panel>
              <PoolManager wallet={w} />
              <ActivityLog address={w.address} />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default WalletPage;
