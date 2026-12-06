import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PieChart, RefreshCcw, Copy, Download, ExternalLink, Wallet, Award } from 'lucide-react';
import { Hero, Panel, MONO } from '../components/ui';
import { CHAINS, NetworkId, UNIONCOIN_HEX, UNION_HEX } from '../chain/config';
import { queryChain } from '../chain/oneshot';
import { loadWallets, activeAddress } from '../chain/tx';
import { UserStats } from '../types';

type Row = { state: 'idle' | 'loading' | 'ok' | 'offline'; native: number | null; union: number | null; line: boolean; funded: boolean };
const empty: Row = { state: 'idle', native: null, union: null, line: false, funded: true };
const fmt = (n: number | null, d = 4) => (n == null ? '—' : n.toLocaleString(undefined, { maximumFractionDigits: d }));
const short = (a?: string | null) => (a ? `${a.slice(0, 7)}…${a.slice(-5)}` : '—');
// Holder tiers are this site's own design, not an on-chain rule
const TIERS: [string, number][] = [['Seed', 1], ['Sprout', 1000], ['Bloom', 100000], ['Guardian', 1000000], ['Champion', 10000000]];

const pickAddr = (net: NetworkId) => { const ws = loadWallets(net); const act = activeAddress(net); return (ws.find((w) => w.address === act) || ws[0])?.address || null; };

export default function Portfolio({ stats, onNavigate }: { stats: UserStats; onNavigate?: (p: string) => void }) {
  const addrs = useMemo<Record<NetworkId, string | null>>(() => ({ XRPL: pickAddr('XRPL'), LUMA: pickAddr('LUMA') }), []);
  const [rows, setRows] = useState<Record<NetworkId, Row>>({ XRPL: empty, LUMA: empty });

  const load = useCallback(async () => {
    for (const net of ['XRPL', 'LUMA'] as NetworkId[]) {
      const a = addrs[net]; if (!a) continue;
      setRows((r) => ({ ...r, [net]: { ...r[net], state: 'loading' } }));
      (async () => {
        const cfg = CHAINS[net];
        try {
          let native: number | null = 0, funded = true;
          try { const i = await queryChain(net, 'account_info', { account: a, ledger_index: 'validated' }); native = Number(i.account_data.Balance) / 1e6; } catch (e: any) { if (/actNotFound|not found/i.test(String(e?.message))) { funded = false; } else throw e; }
          let union = 0, line = false;
          if (funded) {
            const l = await queryChain(net, 'account_lines', { account: a, peer: cfg.unionIssuer, limit: 400 });
            const hit = (l?.lines || []).find((x: any) => cfg.unionCodes.includes(x.currency) || x.currency === UNIONCOIN_HEX || x.currency === UNION_HEX);
            if (hit) { union = Number(hit.balance); line = true; }
          }
          setRows((r) => ({ ...r, [net]: { state: 'ok', native, union, line, funded } }));
        } catch { setRows((r) => ({ ...r, [net]: { ...r[net], state: 'offline' } })); }
      })();
    }
  }, [addrs]);
  useEffect(() => { load(); }, [load]);

  const total = (rows.XRPL.union || 0) + (rows.LUMA.union || 0);
  const ti = TIERS.reduce((acc, t, i) => (total >= t[1] ? i : acc), -1);
  const next = TIERS[ti + 1];
  const pct = next ? Math.min(1, total / next[1]) : 1;
  const lines = (rows.XRPL.line ? 1 : 0) + (rows.LUMA.line ? 1 : 0);
  const copy = () => navigator.clipboard?.writeText(`XRPL: ${addrs.XRPL || '-'}\nLUMA: ${addrs.LUMA || '-'}`).catch(() => {});
  const exp = () => {
    const b = new Blob([JSON.stringify({ exported: new Date().toISOString(), addresses: addrs, XRPL: rows.XRPL, LUMA: rows.LUMA, totalUnion: total }, null, 2)], { type: 'application/json' });
    const u = URL.createObjectURL(b); const el = document.createElement('a'); el.href = u; el.download = 'union-portfolio.json'; el.click(); URL.revokeObjectURL(u);
  };
  const R = 44, C = 2 * Math.PI * R;
  const stat = (r: Row) => (r.state === 'ok' ? ['Live', 'text-emerald-400'] : r.state === 'loading' ? ['Loading', 'text-amber-400'] : r.state === 'offline' ? ['Offline', 'text-red-400'] : ['No wallet', 'text-zinc-500']);

  return (
    <div className="space-y-4 pb-10" data-keep-chain>
      <Hero eyebrow={<><PieChart className="w-3 h-3" /> Portfolio</>} title={<>UNION <span className="gradient-text">Portfolio</span></>}
        subtitle="Your UNION across the XRP Ledger and the LUMA network, read live from both chains for the wallets saved on the Wallet page."
        actions={<button onClick={() => onNavigate?.('wallet')} className="btn-primary px-5 py-2.5 rounded-xl font-extrabold text-sm inline-flex items-center gap-2"><Wallet className="w-4 h-4" /> Manage wallets</button>} />

      <div className="surface hairline p-5 md:p-7 flex flex-col md:flex-row md:items-center gap-6">
        <div className="relative w-32 h-32 shrink-0 mx-auto md:mx-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90"><circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" /><circle cx="50" cy="50" r={R} fill="none" stroke="rgb(var(--c-primary,99 102 241))" style={{ stroke: 'var(--primary, #6366f1)' }} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} /></svg>
          <div className="absolute inset-0 grid place-items-center text-center"><div><Award className="w-5 h-5 mx-auto text-primary" /><div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mt-0.5">{ti >= 0 ? TIERS[ti][0] : 'No tier'}</div></div></div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] tracking-[0.16em] uppercase font-bold text-zinc-500">UNION portfolio · XRPL + LUMA</div>
          <div className="text-4xl md:text-5xl font-black text-white mt-1" style={MONO}>{fmt(total, 2)}</div>
          <div className="text-sm text-zinc-400 mt-1" style={MONO}>{fmt(rows.XRPL.union, 2)} on XRPL · {fmt(rows.LUMA.union, 2)} on LUMA</div>
          <div className="text-xs text-zinc-500 mt-2">{next ? `${fmt(next[1] - total, 0)} more UNION to reach ${next[0]}` : 'Top tier reached'} · tiers are this site's own levels</div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button onClick={load} className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5"><RefreshCcw className="w-3.5 h-3.5" /> Refresh</button>
            <button onClick={copy} className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5"><Copy className="w-3.5 h-3.5" /> Copy addresses</button>
            <button onClick={exp} className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-bold text-zinc-200 inline-flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Export</button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(['XRPL', 'LUMA'] as NetworkId[]).map((net) => { const c = CHAINS[net], r = rows[net], a = addrs[net], [st, cl] = stat(r); return (
          <Panel key={net} title={c.name} meta={<span className={`text-[10px] font-bold uppercase ${cl}`}>{st}</span>}>
            {!a ? <div className="text-sm text-zinc-400">No {net} wallet saved yet. <button className="text-primary font-bold" onClick={() => onNavigate?.('wallet')}>Create or import one</button>.</div> : (
              <div className="space-y-2.5 text-sm">
                {[[c.native, fmt(r.native)], [net === 'XRPL' ? 'UnionCoin' : 'UNION', fmt(r.union)], ['Trustline', r.state !== 'ok' ? '—' : r.line ? 'Set' : 'Not set']].map(([k, v]) => (
                  <div key={k} className="flex justify-between"><span className="text-zinc-400">{k}</span><span className="text-white font-semibold" style={MONO}>{v}</span></div>))}
                {!r.funded && r.state === 'ok' && <div className="text-xs text-amber-400">Account not activated yet — it needs a small {c.native} deposit.</div>}
                <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2"><span className="text-xs text-zinc-500" style={MONO}>{short(a)}</span>
                  <a href={`${c.explorer}/account/${a}`} target="_blank" rel="noreferrer" className="text-xs font-bold text-primary inline-flex items-center gap-1">{c.explorerLabel} <ExternalLink className="w-3 h-3" /></a></div>
              </div>)}
          </Panel>); })}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[['UNION on XRPL', fmt(rows.XRPL.union, 2)], ['UNION on LUMA', fmt(rows.LUMA.union, 2)], ['XRP', fmt(rows.XRPL.native, 2)], ['LUMA', fmt(rows.LUMA.native, 2)], ['Trustlines', `${lines}/2`], ['Gifts given', String(stats.donationsCount)], ['Badges', String(stats.badges.length)], ['Level', String(stats.level)]].map(([k, v]) => (
          <div key={k} className="surface hairline px-4 py-3"><div className="text-[10px] tracking-[0.14em] uppercase font-bold text-zinc-500">{k}</div><div className="text-sm font-semibold text-white mt-1 truncate" style={MONO}>{v}</div></div>))}
      </div>
    </div>
  );
}
