import { CHAINS, NetworkId } from './config';

/** One-off node query for ANY chain (the live connection only serves the active chain). Tries each node in turn. */
export async function queryChain(net: NetworkId, command: string, params: Record<string, unknown> = {}, timeoutMs = 7000): Promise<any> {
  let lastErr: any = new Error('node offline');
  for (const url of CHAINS[net].wss) {
    try {
      return await new Promise<any>((resolve, reject) => {
        const ws = new WebSocket(url);
        const t = setTimeout(() => { try { ws.close(); } catch {} reject(new Error('timeout')); }, timeoutMs);
        ws.onopen = () => ws.send(JSON.stringify({ id: 1, command, ...params }));
        ws.onerror = () => { clearTimeout(t); reject(new Error('connection failed')); };
        ws.onmessage = (m) => {
          clearTimeout(t);
          try { const d = JSON.parse(m.data); ws.close(); d.status === 'error' || d.error ? reject(new Error(d.error_message || d.error)) : resolve(d.result ?? d); } catch (e) { reject(e); }
        };
      });
    } catch (e: any) { lastErr = e; if (/actNotFound|Account not found/i.test(String(e?.message))) throw e; }
  }
  throw lastErr;
}
