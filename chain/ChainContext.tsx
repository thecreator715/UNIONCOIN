import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CHAINS, ChainConfig, DEFAULT_LUMA_ENDPOINT, NetworkId, applyTheme } from './config';

export type NodeStatus = 'connecting' | 'online' | 'offline';

export interface ChainStats {
  status: NodeStatus;
  endpoint: string | null;
  ledgerIndex: number | null;
  avgCloseSeconds: number | null;
  baseFee: number | null;
  reserveBase: number | null;
  reserveInc: number | null;
  serverState: string | null;
  peers: number | null;
  uptime: number | null;
  latencyMs: number | null;
  build: string | null;
  lastCloseAt: number | null;
}

const EMPTY: ChainStats = {
  status: 'connecting', endpoint: null, ledgerIndex: null, avgCloseSeconds: null, baseFee: null, reserveBase: null,
  reserveInc: null, serverState: null, peers: null, uptime: null, latencyMs: null, build: null, lastCloseAt: null,
};

interface Ctx {
  network: NetworkId;
  cfg: ChainConfig;
  isLuma: boolean;
  setNetwork: (n: NetworkId) => void;
  stats: ChainStats;
  lumaEndpoint: string;
  setLumaEndpoint: (u: string) => void;
  reconnect: () => void;
  request: (command: string, params?: Record<string, unknown>) => Promise<any>;
  subscribeLedger: (cb: () => void) => () => void;
}

const ChainCtx = createContext<Ctx | null>(null);
export const useChain = () => {
  const c = useContext(ChainCtx);
  if (!c) throw new Error('useChain outside ChainProvider');
  return c;
};

const lsGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : null;
};

export const ChainProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [network, setNetworkState] = useState<NetworkId>(() => (lsGet('union_network_v1') === 'LUMA' ? 'LUMA' : 'XRPL'));
  const [lumaEndpoint, setLumaEndpointState] = useState<string>(() => lsGet('union_luma_endpoint') || DEFAULT_LUMA_ENDPOINT);
  const [stats, setStats] = useState<ChainStats>(EMPTY);
  const [nonce, setNonce] = useState(0);

  const cfg = CHAINS[network];
  const wsRef = useRef<WebSocket | null>(null);
  const pending = useRef(new Map<number, { res: (v: any) => void; rej: (e: Error) => void; t: number }>());
  const idRef = useRef(1);
  const closeTimes = useRef<number[]>([]);
  const ledgerSubs = useRef(new Set<() => void>());

  const setNetwork = useCallback((n: NetworkId) => { setNetworkState(n); lsSet('union_network_v1', n); }, []);
  const setLumaEndpoint = useCallback((u: string) => { setLumaEndpointState(u); lsSet('union_luma_endpoint', u); }, []);
  const reconnect = useCallback(() => setNonce((n) => n + 1), []);

  // theme follows the active chain (UnionCoin blue on XRPL, LUMA purple/orange on LUMA)
  useEffect(() => { applyTheme(cfg.theme); }, [cfg]);

  const request = useCallback((command: string, params: Record<string, unknown> = {}) => {
    return new Promise<any>((resolve, reject) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return reject(new Error('node offline'));
      const id = idRef.current++;
      const t = window.setTimeout(() => { pending.current.delete(id); reject(new Error('request timed out')); }, 12000);
      pending.current.set(id, { res: resolve, rej: reject, t });
      ws.send(JSON.stringify({ id, command, ...params }));
    });
  }, []);

  const subscribeLedger = useCallback((cb: () => void) => {
    ledgerSubs.current.add(cb);
    return () => { ledgerSubs.current.delete(cb); };
  }, []);

  useEffect(() => {
    let dead = false;
    let ws: WebSocket | null = null;
    let retry: number | undefined;
    let poll: number | undefined;
    let attempt = 0;
    const endpoints = network === 'LUMA'
      ? [lumaEndpoint, ...cfg.wss.filter((w) => w !== lumaEndpoint)]
      : cfg.wss;
    closeTimes.current = [];
    setStats({ ...EMPTY });

    const parseInfo = (info: any, rtt?: number) => {
      const v = info?.validated_ledger;
      setStats((s) => ({
        ...s,
        status: 'online',
        ledgerIndex: num(v?.seq) ?? s.ledgerIndex,
        baseFee: num(v?.base_fee_xrp ?? v?.base_fee_native) ?? (v?.base_fee != null ? num(v.base_fee)! / 1e6 : s.baseFee),
        reserveBase: num(v?.reserve_base_xrp ?? v?.reserve_base_native) ?? (v?.reserve_base != null ? num(v.reserve_base)! / 1e6 : s.reserveBase),
        reserveInc: num(v?.reserve_inc_xrp ?? v?.reserve_inc_native) ?? (v?.reserve_inc != null ? num(v.reserve_inc)! / 1e6 : s.reserveInc),
        serverState: info?.server_state ?? s.serverState,
        peers: num(info?.peers) ?? s.peers,
        uptime: num(info?.uptime) ?? s.uptime,
        build: info?.build_version ?? s.build,
        latencyMs: rtt ?? s.latencyMs,
      }));
    };

    const connect = () => {
      if (dead) return;
      const url = endpoints[attempt % endpoints.length];
      attempt++;
      setStats((s) => ({ ...s, status: s.ledgerIndex != null ? s.status : 'connecting', endpoint: url }));
      let opened = false;
      try { ws = new WebSocket(url); } catch { retry = window.setTimeout(connect, 4000); return; }
      wsRef.current = ws;
      const guard = window.setTimeout(() => { if (!opened) try { ws?.close(); } catch {} }, 8000);

      ws.onopen = () => {
        opened = true;
        window.clearTimeout(guard);
        const t0 = performance.now();
        request('server_info').then((r) => parseInfo(r?.info, Math.round(performance.now() - t0))).catch(() => {});
        request('subscribe', { streams: ['ledger'] }).then((r) => {
          if (r?.ledger_index != null) setStats((s) => ({ ...s, status: 'online', ledgerIndex: num(r.ledger_index), lastCloseAt: Date.now() }));
        }).catch(() => {});
        poll = window.setInterval(() => {
          const t1 = performance.now();
          request('server_info').then((r) => parseInfo(r?.info, Math.round(performance.now() - t1))).catch(() => {});
        }, 20000);
      };
      ws.onmessage = (ev) => {
        let m: any;
        try { m = JSON.parse(ev.data); } catch { return; }
        if (m.id != null && pending.current.has(m.id)) {
          const p = pending.current.get(m.id)!;
          pending.current.delete(m.id);
          window.clearTimeout(p.t);
          if (m.status === 'error' || m.error) p.rej(new Error(m.error_message || m.error || 'error'));
          else p.res(m.result ?? m);
          return;
        }
        if (m.type === 'ledgerClosed') {
          const now = Date.now();
          closeTimes.current = [...closeTimes.current, now].slice(-12);
          const ts = closeTimes.current;
          const avg = ts.length > 1 ? (ts[ts.length - 1] - ts[0]) / (ts.length - 1) / 1000 : null;
          setStats((s) => ({
            ...s,
            status: 'online',
            ledgerIndex: num(m.ledger_index) ?? s.ledgerIndex,
            avgCloseSeconds: avg ?? s.avgCloseSeconds,
            lastCloseAt: now,
            baseFee: m.fee_base != null ? num(m.fee_base)! / 1e6 : s.baseFee,
            reserveBase: m.reserve_base != null ? num(m.reserve_base)! / 1e6 : s.reserveBase,
            reserveInc: m.reserve_inc != null ? num(m.reserve_inc)! / 1e6 : s.reserveInc,
          }));
          ledgerSubs.current.forEach((cb) => { try { cb(); } catch {} });
        }
      };
      ws.onclose = () => {
        window.clearTimeout(guard);
        window.clearInterval(poll);
        pending.current.forEach((p) => { window.clearTimeout(p.t); p.rej(new Error('closed')); });
        pending.current.clear();
        if (dead) return;
        setStats((s) => ({ ...s, status: 'offline' }));
        retry = window.setTimeout(connect, opened ? 2500 : 4000);
      };
      ws.onerror = () => { try { ws?.close(); } catch {} };
    };
    connect();

    return () => {
      dead = true;
      window.clearTimeout(retry);
      window.clearInterval(poll);
      wsRef.current = null;
      try { ws?.close(); } catch {}
    };
  }, [network, lumaEndpoint, nonce, cfg, request]);

  const value = useMemo<Ctx>(() => ({
    network, cfg, isLuma: network === 'LUMA', setNetwork, stats, lumaEndpoint, setLumaEndpoint, reconnect, request, subscribeLedger,
  }), [network, cfg, setNetwork, stats, lumaEndpoint, setLumaEndpoint, reconnect, request, subscribeLedger]);

  return <ChainCtx.Provider value={value}>{children}</ChainCtx.Provider>;
};
