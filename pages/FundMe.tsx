import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HeartHandshake, Zap, ExternalLink, Download, Users, Coins, Megaphone, RefreshCw } from 'lucide-react';
import { useChain } from '../chain/ChainContext';
import { Hero, Panel, StatCard, MONO } from '../components/ui';
import { toClassic } from '../chain/tx';
import { sendNative, activeWallet } from '../services/autopay';

const NEW_MEMO = 'union-fund-new';
const GIVE_MEMO = 'union-fund';
const CATS = ['Medical', 'Education', 'Animals', 'Community', 'Faith', 'Emergency', 'Creative', 'Other'];
const hexToStr = (h: string) => { try { return decodeURIComponent(h.replace(/(..)/g, '%$1')); } catch { return ''; } };
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const short = (a: string) => `${a.slice(0, 7)}…${a.slice(-5)}`;
const validAddr = (a: string) => { try { return !!toClassic(a.trim()) && /^[rL]/.test(a.trim()); } catch { return false; } };

export interface Campaign { id: string; title: string; desc: string; goal: number; wallet: string; cat: string; creator: string; t: number }
interface Prog { raised: number; supporters: number; gifts: number }

const seedOf = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines: number) {
  const words = text.split(/\s+/); let line = ''; let n = 0;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(n === maxLines - 1 ? line + '…' : line, x, y + n * lh); n++; line = w; if (n >= maxLines) return; } else line = test;
  }
  if (line && n < maxLines) ctx.fillText(line, x, y + n * lh);
}

export function drawCard(canvas: HTMLCanvasElement, c: { id: string; title: string; desc: string; goal: number; wallet: string; cat: string; creator: string }, raised: number, native: string, netName: string, supporters: number) {
  const W = 1080, H = 1440; canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!; const sd = seedOf(c.id);
  const h1 = sd % 360, h2 = (h1 + 70 + ((sd >>> 8) % 120)) % 360;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, `hsl(${h1} 85% 32%)`); g.addColorStop(0.55, `hsl(${h2} 80% 40%)`); g.addColorStop(1, `hsl(${(h2 + 40) % 360} 90% 18%)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) { // soft orbs
    const r = 220 + ((sd >>> (i * 3)) % 260); const x = ((sd >>> (i * 5)) % W), y = ((sd >>> (i * 7 + 2)) % H);
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `hsla(${(h1 + i * 50) % 360} 90% 65% / .28)`); rg.addColorStop(1, 'hsla(0 0% 0% / 0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.beginPath(); (ctx as any).roundRect(36, 36, W - 72, H - 72, 48); ctx.stroke();
  const F = 'Inter, system-ui, -apple-system, Segoe UI, sans-serif', M = 'JetBrains Mono, ui-monospace, Menlo, monospace';
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = `700 34px ${F}`; ctx.fillText('UNIONCOIN · FUND ME', 90, 130);
  ctx.textAlign = 'right'; ctx.font = `600 30px ${M}`; ctx.fillText(`#${c.id.slice(0, 6).toUpperCase()}`, W - 90, 130); ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,.16)'; (ctx as any).roundRect(90, 190, ctx.measureText(c.cat.toUpperCase()).width + 130, 60, 30); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `800 28px ${F}`; ctx.fillText(c.cat.toUpperCase(), 118, 230);
  ctx.fillStyle = '#fff'; ctx.font = `800 84px ${F}`; wrap(ctx, c.title, 90, 380, W - 180, 98, 3);
  ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.font = `500 36px ${F}`; wrap(ctx, c.desc, 90, 720, W - 180, 52, 5);
  const pct = c.goal > 0 ? Math.min(100, (raised / c.goal) * 100) : 0;
  ctx.fillStyle = '#fff'; ctx.font = `800 110px ${M}`; ctx.fillText(fmt(raised), 90, 1080);
  ctx.font = `600 38px ${F}`; ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillText(`${native} raised of ${fmt(c.goal)} ${native} goal`, 90, 1135);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; (ctx as any).roundRect(90, 1170, W - 180, 34, 17); ctx.fill();
  const bg = ctx.createLinearGradient(90, 0, W - 90, 0); bg.addColorStop(0, '#5b8def'); bg.addColorStop(1, '#a78bfa');
  ctx.fillStyle = bg; if (pct > 0) { (ctx as any).roundRect(90, 1170, Math.max(34, ((W - 180) * pct) / 100), 34, 17); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = `700 34px ${F}`; ctx.fillText(`${pct.toFixed(1)}%  ·  ${supporters} supporter${supporters === 1 ? '' : 's'}`, 90, 1262);
  ctx.font = `500 26px ${M}`; ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.fillText(`Wallet ${short(c.wallet)}`, 90, 1320); ctx.textAlign = 'right'; ctx.fillText(`${netName} · by ${short(c.creator)}`, W - 90, 1320); ctx.textAlign = 'left';
}

const NftCanvas: React.FC<{ c: Campaign; raised: number; supporters: number; native: string; net: string; onClick?: () => void }> = ({ c, raised, supporters, native, net }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawCard(ref.current, c, raised, native, net, supporters); }, [c, raised, supporters, native, net]);
  const dl = () => ref.current?.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `fundme-${c.id.slice(0, 8)}.png`; a.click(); }, 'image/png');
  return (
    <div>
      <canvas ref={ref} className="w-full h-auto rounded-2xl border border-white/10" style={{ aspectRatio: '3 / 4' }} />
      <button onClick={dl} className="btn-ghost w-full mt-2 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2"><Download className="w-3.5 h-3.5" /> Save PNG</button>
    </div>
  );
};

const FundMe: React.FC = () => {
  const { cfg, request, stats } = useChain();
  const native = cfg.native; const net = cfg.name.includes('LUMA') ? 'LUMA' : 'XRPL'; const treasury = cfg.donationAddress;
  const wallet = activeWallet(net);
  const [camps, setCamps] = useState<Campaign[] | null>(null);
  const [prog, setProg] = useState<Record<string, Prog>>({});
  const [err, setErr] = useState(''); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [f, setF] = useState({ title: '', desc: '', goal: 100, wallet: '', cat: 'Community' });
  const [amts, setAmts] = useState<Record<string, number>>({});
  const walletVal = f.wallet || wallet?.address || '';

  const loadCamps = useCallback(async () => {
    try {
      const out: Campaign[] = []; let marker: any;
      for (let i = 0; i < 6; i++) {
        const r = await request('account_tx', { account: toClassic(treasury), limit: 200, ...(marker ? { marker } : {}) });
        for (const x of r?.transactions || []) {
          const tx = x.tx_json || x.tx || {}; const meta = x.meta || {};
          if (tx.TransactionType !== 'Payment' || meta.TransactionResult !== 'tesSUCCESS' || tx.Destination !== toClassic(treasury)) continue;
          const mm = (tx.Memos || []).map((m: any) => m.Memo || {}).find((m: any) => hexToStr(m.MemoType || '') === NEW_MEMO);
          if (!mm) continue;
          try {
            const j = JSON.parse(hexToStr(mm.MemoData || '')); if (!j.t || !j.w || !(j.g > 0)) continue;
            out.push({ id: x.hash || tx.hash, title: String(j.t).slice(0, 60), desc: String(j.d || '').slice(0, 280), goal: Number(j.g), wallet: String(j.w), cat: String(j.c || 'Other'), creator: tx.Account, t: ((tx.date ?? x.date ?? 0) + 946684800) * 1000 });
          } catch { /* skip */ }
        }
        marker = r?.marker; if (!marker) break;
      }
      setCamps(out.sort((a, b) => b.t - a.t)); setErr('');
    } catch (e: any) { setErr(String(e.message || e)); }
  }, [request, treasury]);
  useEffect(() => { if (stats.status !== 'offline') loadCamps(); const t = setInterval(loadCamps, 60000); return () => clearInterval(t); }, [loadCamps, stats.status]);

  const loadProg = useCallback(async (c: Campaign) => {
    try {
      let raised = 0, gifts = 0; const sup = new Set<string>(); let marker: any;
      for (let i = 0; i < 3; i++) {
        const r = await request('account_tx', { account: toClassic(c.wallet), limit: 200, ...(marker ? { marker } : {}) });
        for (const x of r?.transactions || []) {
          const tx = x.tx_json || x.tx || {}; const meta = x.meta || {};
          if (tx.TransactionType !== 'Payment' || meta.TransactionResult !== 'tesSUCCESS' || tx.Destination !== toClassic(c.wallet)) continue;
          const mm = (tx.Memos || []).map((m: any) => m.Memo || {}).find((m: any) => hexToStr(m.MemoType || '') === GIVE_MEMO && hexToStr(m.MemoData || '') === c.id);
          if (!mm) continue; const d = meta.delivered_amount ?? tx.Amount; if (typeof d !== 'string') continue;
          raised += Number(d) / 1e6; gifts++; sup.add(tx.Account);
        }
        marker = r?.marker; if (!marker) break;
      }
      setProg((p) => ({ ...p, [c.id]: { raised, supporters: sup.size, gifts } }));
    } catch { /* leave unknown */ }
  }, [request]);
  useEffect(() => { (camps || []).slice(0, 24).forEach(loadProg); }, [camps, loadProg]);

  const memoJson = JSON.stringify({ t: f.title.trim(), d: f.desc.trim(), g: f.goal, w: walletVal.trim(), c: f.cat });
  const memoBytes = new TextEncoder().encode(memoJson).length;
  const formOk = f.title.trim().length >= 3 && f.goal > 0 && validAddr(walletVal) && memoBytes < 900 && !!wallet;

  const create = async () => {
    setBusy('new'); setMsg(null);
    try { const r = await sendNative(request, net, treasury, 0.000001, { type: NEW_MEMO, data: memoJson }); setMsg({ ok: true, text: `Campaign published on-ledger (tx ${r.hash.slice(0, 10)}…). It appears below shortly.` }); setF({ title: '', desc: '', goal: 100, wallet: '', cat: 'Community' }); setTimeout(loadCamps, 4000); }
    catch (e: any) { setMsg({ ok: false, text: String(e.message || e) }); }
    setBusy(null);
  };
  const give = async (c: Campaign) => {
    const amt = amts[c.id] ?? 10; setBusy(c.id); setMsg(null);
    try { const r = await sendNative(request, net, c.wallet, amt, { type: GIVE_MEMO, data: c.id }); setMsg({ ok: true, text: `Sent ${fmt(amt)} ${native} to “${c.title}”. Tx ${r.hash.slice(0, 10)}…` }); setTimeout(() => loadProg(c), 3000); }
    catch (e: any) { setMsg({ ok: false, text: String(e.message || e) }); }
    setBusy(null);
  };

  const totals = useMemo(() => { let r = 0, s = 0; Object.values(prog).forEach((p) => { r += p.raised; s += p.supporters; }); return { r, s }; }, [prog]);
  const previewC = { id: String(seedOf(f.title + walletVal).toString(16)).padStart(8, '0') + '0'.repeat(56), title: f.title || 'Your cause title', desc: f.desc || 'Tell supporters what you are raising for and why it matters.', goal: f.goal || 0, wallet: walletVal || 'rYourWalletAddress', cat: f.cat, creator: wallet?.address || 'rYourWalletAddress' };
  const pRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (pRef.current) drawCard(pRef.current, previewC, 0, native, net, 0); });

  const inp = 'w-full rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2.5 text-sm text-white outline-none focus:border-primary';
  return (
    <div className="space-y-4">
      <Hero eyebrow={<><Megaphone className="w-3 h-3" /> Wallet-to-wallet · no platform fee</>} title={<>Fund <span className="gradient-text">Me</span></>}
        subtitle={`Create a sponsorship campaign for any cause, link the wallet that should collect, and get a shareable gradient card. Gifts go straight to that wallet in ${native}; progress is read from the ledger.`}
        right={<div className="w-20 h-20 rounded-3xl bg-brand grid place-items-center text-white" style={{ boxShadow: '0 0 40px -8px var(--primary-glow)' }}><HeartHandshake className="w-9 h-9" /></div>} />
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Campaigns" value={camps ? camps.length : '…'} icon={<Megaphone className="w-4 h-4" />} />
        <StatCard label="Raised" value={`${fmt(totals.r)} ${native}`} hint="tracked by memo" icon={<Coins className="w-4 h-4" />} />
        <StatCard label="Supporters" value={totals.s} icon={<Users className="w-4 h-4" />} />
      </div>
      {msg && <p className={`text-xs ${msg.ok ? 'text-emerald-400' : 'text-amber-400'}`}>{msg.text}</p>}

      <Panel title="Create a campaign" icon={<Megaphone className="w-4 h-4 text-primary" />} meta="published on-ledger">
        <div className="grid lg:grid-cols-[1fr_320px] gap-6">
          <div className="space-y-3">
            <input className={inp} placeholder="Campaign title" maxLength={60} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <textarea className={inp} rows={4} placeholder="What are you raising for?" maxLength={280} value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <div className="relative"><input type="number" min={1} className={inp} value={f.goal} onChange={(e) => setF({ ...f, goal: Number(e.target.value) })} style={MONO} /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400 font-bold">{native}</span></div>
              <select className={inp} value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>{CATS.map((c) => <option key={c} value={c} className="bg-zinc-900">{c}</option>)}</select>
            </div>
            <input className={inp} placeholder={wallet ? `Collecting wallet (default: your connected ${short(wallet.address)})` : 'Collecting wallet address'} value={f.wallet} onChange={(e) => setF({ ...f, wallet: e.target.value })} style={MONO} />
            {walletVal && !validAddr(walletVal) && <p className="text-[11px] text-amber-400">That doesn’t look like a valid {net} address.</p>}
            <p className="text-[11px] text-zinc-500">Publishing sends a 0.000001 {native} notice to the foundation wallet with your campaign details (plus the ledger fee). {!wallet && <span className="text-amber-400">Connect a wallet on the Wallet page first.</span>}</p>
            <button disabled={!formOk || busy === 'new'} onClick={create} className="btn-primary w-full py-3 rounded-xl font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40"><Zap className="w-4 h-4" />{busy === 'new' ? 'Publishing…' : 'Publish campaign'}</button>
          </div>
          <div><p className="text-[11px] text-zinc-500 mb-2 uppercase tracking-widest">Live preview</p><canvas ref={pRef} className="w-full h-auto rounded-2xl border border-white/10" style={{ aspectRatio: '3 / 4' }} /></div>
        </div>
      </Panel>

      <div className="flex items-center justify-between"><h3 className="text-white font-bold">Active campaigns</h3><button onClick={loadCamps} className="btn-ghost p-2 rounded-lg" title="Refresh"><RefreshCw className="w-4 h-4" /></button></div>
      {err && <p className="text-xs text-amber-400">Couldn’t read the ledger: {err}</p>}
      {camps && camps.length === 0 && <p className="text-sm text-zinc-500 text-center py-10">No campaigns yet. Be the first to publish one.</p>}
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {(camps || []).map((c) => {
          const p = prog[c.id]; const pct = p ? Math.min(100, (p.raised / c.goal) * 100) : 0;
          return (
            <div key={c.id} className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-3">
              <NftCanvas c={c} raised={p?.raised || 0} supporters={p?.supporters || 0} native={native} net={net} />
              <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden my-3"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--primary-gradient)' }} /></div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-2"><span style={MONO}>{p ? fmt(p.raised) : '…'} / {fmt(c.goal)} {native}</span><span>{p?.gifts || 0} gifts</span></div>
              <div className="flex gap-2">
                <input type="number" min={0.000001} step="any" value={amts[c.id] ?? 10} onChange={(e) => setAmts({ ...amts, [c.id]: Number(e.target.value) })} className="w-24 rounded-xl bg-white/[0.04] border border-white/10 px-2 text-sm text-white outline-none focus:border-primary" style={MONO} />
                <button disabled={!wallet || busy === c.id} onClick={() => give(c)} className="btn-primary flex-1 py-2.5 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-40"><Zap className="w-4 h-4" />{busy === c.id ? 'Sending…' : 'Fund this'}</button>
              </div>
              <a href={`${cfg.explorer}/tx/${c.id}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[11px] text-primary">Campaign record <ExternalLink className="w-3 h-3" /></a>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default FundMe;
