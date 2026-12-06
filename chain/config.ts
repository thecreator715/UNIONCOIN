// Chain configuration — mirrors the LoveCoin Network app's XRPL / LUMA setup, with UNION as the featured token.

export type NetworkId = 'XRPL' | 'LUMA';

export interface ChainTheme {
  color: string;
  accent: string;
  gradient: string;
  glow: string;
  border: string;
  surface: string;
}

export interface TokenRow {
  symbol: string;
  name: string;
  supply?: string;
  issuer?: string;
  note?: string;
}

export interface ChainConfig {
  id: NetworkId;
  name: string;
  short: string;
  native: string;
  addressPrefix: string;
  wss: string[];
  walletLabel: string;
  walletUrl: string;
  explorer: string;
  explorerLabel: string;
  /** UNION issuer on this chain */
  unionIssuer: string;
  /** currency codes UNION can appear under on this chain (display code first) */
  unionCodes: string[];
  /** the address donations / bridge deposits are sent to on this chain */
  donationAddress: string;
  theme: ChainTheme;
}

// "UnionCoin" / "UNION" padded to a 160-bit hex currency code
export const UNIONCOIN_HEX = '556E696F6E436F696E0000000000000000000000';
export const UNION_HEX = '554E494F4E000000000000000000000000000000';

export const CHAINS: Record<NetworkId, ChainConfig> = {
  XRPL: {
    id: 'XRPL',
    name: 'XRP Ledger',
    short: 'XRPL',
    native: 'XRP',
    addressPrefix: 'r',
    wss: ['wss://xrplcluster.com', 'wss://s1.ripple.com', 'wss://s2.ripple.com'],
    walletLabel: 'Xaman',
    walletUrl: 'https://xaman.app',
    explorer: 'https://xrpscan.com',
    explorerLabel: 'XRPScan',
    unionIssuer: 'rMYeffeDZeJtMWDM7StFj3hQxpB5KL6hfa',
    unionCodes: ['UnionCoin', UNIONCOIN_HEX, 'UNIONCOIN'],
    donationAddress: 'rphatRpwXcPAo7CVm46dC78JAQ6kLMqb2M',
    theme: {
      color: '#3b82f6',
      accent: '#8b5cf6',
      gradient: 'linear-gradient(135deg, #2563eb 0%, #6d28d9 100%)',
      glow: 'rgba(59,130,246,0.35)',
      border: 'rgba(59,130,246,0.3)',
      surface: '#07080f',
    },
  },
  LUMA: {
    id: 'LUMA',
    name: 'LUMA Network',
    short: 'LUMA',
    native: 'LUMA',
    addressPrefix: 'L',
    wss: ['wss://luma-node.aixalpha.workers.dev', 'wss://node.starsky-luma.org', 'wss://node.lumanetwork.org'],
    walletLabel: 'Starsky',
    walletUrl: 'https://starsky-luma.org',
    explorer: 'https://lumanetwork.org',
    explorerLabel: 'LUMA Scan',
    unionIssuer: 'L2YGdChvLRq8mses2dTB7e89dJXAmobS3t',
    unionCodes: ['UNION', UNION_HEX],
    // LUMA Mainnet genesis wallet (public address). Change here if charity donations should land elsewhere.
    donationAddress: 'LKGEx5eoXpEEofnHpbgyXaMY6oZGBx2wbz',
    theme: {
      color: '#a855f7',
      accent: '#fb923c',
      gradient: 'linear-gradient(135deg, #9333ea 0%, #f97316 100%)',
      glow: 'rgba(168,85,247,0.38)',
      border: 'rgba(168,85,247,0.32)',
      surface: '#08060d',
    },
  },
};

export const LUMA_BRIDGE_VAULT = 'Ld7JeXL2eu3u41BjmPgJaovX2oUkgggxxT';
export const LUMA_GENESIS_WALLET = 'LKGEx5eoXpEEofnHpbgyXaMY6oZGBx2wbz';
export const XRPL_BRIDGE_WALLET = 'rphatRpwXcPAo7CVm46dC78JAQ6kLMqb2M';
export const LUMA_NETWORK_IDS = { mainnet: 4242, testnet: 4243 };
export const DEFAULT_LUMA_ENDPOINT = CHAINS.LUMA.wss[0];

/** Mainnet tokens issued on LUMA (genesis supply sits in the genesis wallet). */
export const LUMA_TOKENS: TokenRow[] = [
  { symbol: 'UNION', name: 'UnionCoin', supply: '50,000,000,000', issuer: 'L2YGdChvLRq8mses2dTB7e89dJXAmobS3t' },
  { symbol: 'LOVE', name: 'LoveCoin', supply: '1,000,000,000', issuer: 'LKLK7zjVEZ4KJw2in6ceeyKrzggS8Pmnvo' },
  { symbol: 'BONSAI', name: 'BONSAI', supply: '1,000,000,000', issuer: 'L5Lqh7CmbRBwuFxApdj8Xpv3Stzg37UTao' },
  { symbol: 'AIX', name: 'AIX', supply: '100,000,000', issuer: 'L2DGSboPXo3M1NKzDgWeQtj26QHNwLwWHY' },
];

/** Bridge lanes between LUMA and XRPL (1:1, flat 1% fee kept by the bridge). */
export const BRIDGE_LANES = [
  { luma: 'UNION', xrpl: 'UnionCoin', note: `XRPL issuer ${CHAINS.XRPL.unionIssuer.slice(0, 7)}…${CHAINS.XRPL.unionIssuer.slice(-5)}` },
  { luma: 'LOVE', xrpl: 'LOVE', note: 'XRPL issuer rDpdyF…sgfs' },
  { luma: 'BONSAI', xrpl: 'BONSAI', note: 'Issuer r3TWS5…wjUyu' },
  { luma: 'AIX', xrpl: 'AIX', note: 'Issuer rfZxQo…zadz' },
  { luma: 'USD', xrpl: 'RLUSD', note: '1:1' },
  { luma: 'XRPZ', xrpl: 'XRP', note: '1:1' },
];

// ---------- colour helpers: derive Tailwind shade scales from a theme colour ----------
export const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  const f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
};
const mixRgb = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] =>
  [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as [number, number, number];

const SHADE_STEPS: Record<number, [boolean, number]> = {
  // [towardsWhite, amount]
  50: [true, 0.92], 100: [true, 0.82], 200: [true, 0.65], 300: [true, 0.45], 400: [true, 0.22],
  500: [true, 0], 600: [false, 0.14], 700: [false, 0.32], 800: [false, 0.52], 900: [false, 0.7], 950: [false, 0.86],
};
export const shadeScale = (hex: string): Record<number, string> => {
  const base = hexToRgb(hex);
  const out: Record<number, string> = {};
  for (const [k, [light, amt]] of Object.entries(SHADE_STEPS)) {
    const rgb = mixRgb(base, light ? [255, 255, 255] : [0, 0, 0], amt);
    out[Number(k)] = rgb.join(' ');
  }
  return out;
};
export const mixHex = (a: string, b: string, t: number) => {
  const m = mixRgb(hexToRgb(a), hexToRgb(b), t);
  return '#' + m.map((v) => v.toString(16).padStart(2, '0')).join('');
};

export function applyTheme(theme: ChainTheme) {
  const root = document.documentElement.style;
  root.setProperty('--primary-color', theme.color);
  root.setProperty('--primary-rgb', hexToRgb(theme.color).join(' '));
  root.setProperty('--accent-color', theme.accent);
  root.setProperty('--accent-rgb', hexToRgb(theme.accent).join(' '));
  root.setProperty('--primary-gradient', theme.gradient);
  root.setProperty('--primary-glow', theme.glow);
  root.setProperty('--primary-border', theme.border);
  root.setProperty('--surface-color', theme.surface);
  const blue = shadeScale(theme.color);
  const purple = shadeScale(theme.accent);
  const indigo = shadeScale(mixHex(theme.color, theme.accent, 0.5));
  for (const s of Object.keys(blue)) {
    root.setProperty(`--blue-${s}`, blue[Number(s)]);
    root.setProperty(`--purple-${s}`, purple[Number(s)]);
    root.setProperty(`--indigo-${s}`, indigo[Number(s)]);
  }
}
