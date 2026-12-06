import React from 'react';
import { ExternalLink, Globe, Wallet, ShieldCheck, Link2, Layers } from 'lucide-react';
import { useChain } from '../chain/ChainContext';
import { useUnionMarket } from '../chain/useUnionMarket';
import { CHAINS, LUMA_BRIDGE_VAULT, XRPL_BRIDGE_WALLET } from '../chain/config';
import { CopyField, KV, PageHeader, SectionTitle, StatusDot, fmtBig, fmtPrice } from '../components/ui';

const NetworkPage: React.FC = () => {
  const { network, cfg, stats, setNetwork } = useChain();
  const m = useUnionMarket();
  const luma = network === 'LUMA';
  const c = cfg.native;

  const steps = luma
    ? [
        `Open ${cfg.walletLabel} and create or import a LUMA wallet (addresses start with “L”).`,
        `Fund it with a little ${c} — the account reserve and fees are paid in ${c}.`,
        'Add a trust line to UNION using the issuer address below.',
        'Receive or bridge UNION, then send, hold, donate or trade it in Starsky.',
      ]
    : [
        `Open ${cfg.walletLabel} (or any XRPL wallet) — addresses start with “r”.`,
        `Hold the account reserve in ${c}; fees are tiny fractions of ${c}.`,
        'Add a trust line to UnionCoin using the issuer address below.',
        'Receive, hold, donate or trade UnionCoin on the XRPL DEX and AMM.',
      ];

  return (
    <div data-keep-chain className="space-y-12 pb-24 w-full">
      <PageHeader
        eyebrow={<><Globe size={12} /> Network</>}
        title={<>UnionCoin on <span className="gradient-text">{cfg.name}</span></>}
        subtitle={luma
          ? 'UNION is issued on the LUMA Network, an XRPL-protocol chain by BONSAI with its own native token and fast, low-fee ledgers — the same humanitarian mission, a second home.'
          : 'UnionCoin began on the XRP Ledger. It is a standard issued currency held through a trust line, tradable on the XRPL DEX and AMM.'}
        actions={<>
          <a href={cfg.walletUrl} target="_blank" rel="noreferrer" className="btn-primary"><Wallet size={15} /> Open {cfg.walletLabel}</a>
          <a href={cfg.explorer} target="_blank" rel="noreferrer" className="btn-ghost">{cfg.explorerLabel} <ExternalLink size={13} /></a>
        </>}
      />

      <div className="inline-flex p-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
        {(['XRPL', 'LUMA'] as const).map((n) => (
          <button key={n} onClick={() => setNetwork(n)}
            className={`px-5 h-9 rounded-full text-xs font-extrabold tracking-wider cursor-pointer ${network === n ? 'text-white' : 'text-zinc-400 hover:text-white'}`}
            style={network === n ? { background: 'var(--primary-gradient)' } : undefined}>{n}</button>
        ))}
      </div>

      <section className="grid lg:grid-cols-2 gap-6">
        <div className="surface hairline p-6">
          <SectionTitle kicker="About UNION" title={`The token on ${cfg.short}`} />
          <KV k="Name" v="UnionCoin" />
          <KV k="Ticker" v={luma ? 'UNION' : 'UnionCoin'} />
          <KV k="Issued on" v={cfg.name} />
          <KV k="Max supply" v="50,000,000,000" />
          <KV k="Circulating (live)" v={m.status === 'ok' || m.status === 'partial' ? fmtBig(m.circulating) : '—'} />
          <KV k={`Price (${c}, live)`} v={fmtPrice(m.priceNative)} />
          <KV k="Pool fee" v={m.feePct != null ? `${m.feePct}%` : '—'} />
          <div className="mt-4"><CopyField label={`UNION issuer on ${cfg.short}`} value={cfg.unionIssuer} /></div>
          <p className="mt-3 text-xs text-zinc-500">Live figures come straight from the {cfg.short} node; a dash means the node has no data (for example no pool yet) or is unreachable.</p>
        </div>
        <div className="surface hairline p-6">
          <SectionTitle kicker="The network" title={cfg.name} />
          <KV k="Native token" v={c} />
          <KV k="Address prefix" v={`“${cfg.addressPrefix}…”`} />
          <KV k="Status" v={<span className="inline-flex items-center gap-2"><StatusDot state={stats.status} />{stats.status}</span>} />
          <KV k="Ledger" v={stats.ledgerIndex != null ? `#${stats.ledgerIndex.toLocaleString()}` : '—'} />
          <KV k="Avg close" v={stats.avgCloseSeconds != null ? `${stats.avgCloseSeconds.toFixed(1)}s` : '—'} />
          <KV k="Base fee" v={stats.baseFee != null ? `${stats.baseFee} ${c}` : '—'} />
          <KV k="Reserve" v={stats.reserveBase != null ? `${stats.reserveBase} ${c}` : '—'} />
          <KV k="Endpoint" v={stats.endpoint ?? cfg.wss[0]} />
        </div>
      </section>

      <section>
        <SectionTitle kicker="Get started" title={`Hold UNION on ${cfg.short}`} />
        <ol className="grid md:grid-cols-2 gap-4">
          {steps.map((s, i) => (
            <li key={i} className="surface hairline p-5 flex gap-4">
              <span className="w-8 h-8 rounded-full bg-primary/15 text-primary font-extrabold text-sm flex items-center justify-center shrink-0">{i + 1}</span>
              <span className="text-sm text-zinc-300 leading-relaxed">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      {luma && (
        <section>
          <SectionTitle kicker="Bridge" title="Move UNION between XRPL and LUMA" />
          <div className="grid md:grid-cols-2 gap-4 text-sm text-zinc-300">
            <div className="surface hairline p-5">
              <b className="text-white">XRPL → LUMA</b>
              <p className="mt-2 text-zinc-400">Pay the XRPL bridge wallet with memo type <code className="text-primary">luma-bridge</code> and memo data <code className="text-primary break-all">luma:&lt;your L address&gt;</code>.</p>
            </div>
            <div className="surface hairline p-5">
              <b className="text-white">LUMA → XRPL</b>
              <p className="mt-2 text-zinc-400">Pay the LUMA vault with memo type <code className="text-primary">luma-bridge</code> and memo data <code className="text-primary break-all">xrpl:&lt;your r address&gt;[:tag]</code>.</p>
            </div>
          </div>
          <div className="mt-4 grid md:grid-cols-2 gap-4">
            <CopyField label="LUMA bridge vault" value={LUMA_BRIDGE_VAULT} />
            <CopyField label="XRPL bridge wallet" value={XRPL_BRIDGE_WALLET} />
          </div>
          <p className="mt-3 text-xs text-zinc-500">The fee is 1% by default. You need a UNION trust line on the destination side first. Status feed: node.starsky-luma.org/panel/main/api/public/bridge</p>
        </section>
      )}

      <section>
        <SectionTitle kicker="Compare" title="XRPL vs LUMA" />
        <div className="surface hairline overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-[11px] font-extrabold uppercase tracking-[0.18em] text-zinc-500">
                <th className="p-4"> </th><th className="p-4">XRPL</th><th className="p-4">LUMA</th>
              </tr>
            </thead>
            <tbody className="text-zinc-300">
              {[
                ['Native token', CHAINS.XRPL.native, CHAINS.LUMA.native],
                ['Addresses', 'r…', 'L…'],
                ['UNION issuer', CHAINS.XRPL.unionIssuer, CHAINS.LUMA.unionIssuer],
                ['Wallet', CHAINS.XRPL.walletLabel, CHAINS.LUMA.walletLabel],
                ['Explorer', CHAINS.XRPL.explorerLabel, CHAINS.LUMA.explorerLabel],
                ['In-app modules', 'Full (donate, deployments, monthly, trade)', 'Full — same pages, LUMA rails'],
              ].map((r) => (
                <tr key={r[0]} className="border-t border-white/[0.06]">
                  <td className="p-4 font-bold text-zinc-400">{r[0]}</td>
                  <td className="p-4 break-all">{r[1]}</td>
                  <td className="p-4 break-all">{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid sm:grid-cols-3 gap-4 text-xs text-zinc-400">
        <div className="surface hairline p-4 flex gap-3"><ShieldCheck size={16} className="text-primary shrink-0" />Always verify the issuer address before adding a trust line.</div>
        <div className="surface hairline p-4 flex gap-3"><Layers size={16} className="text-primary shrink-0" />UNION on XRPL and UNION on LUMA are separate issuances, bridged 1:1.</div>
        <div className="surface hairline p-4 flex gap-3"><Link2 size={16} className="text-primary shrink-0" />Switch networks with the toggle above or in the top bar.</div>
      </div>
    </div>
  );
};

export default NetworkPage;
