const REWARD_WALLET = 'rphatRpwXcPAo7CVm46dC78JAQ6kLMqb2M';

// ---- minimal XRPL codec (no dependencies): base58check, Payment serialisation, ed25519 signing via WebCrypto ----
const ALPHA = 'rpshnaf39wBUDNEGHJKLM4PQRST7VWXYZ2bcdeCg65jkm8oFqi1tuvAxyz';
const b58dec = (s) => { let n = 0n; for (const c of s) { const i = ALPHA.indexOf(c); if (i < 0) throw new Error('bad base58'); n = n * 58n + BigInt(i); } let hex = n.toString(16); if (hex.length % 2) hex = '0' + hex; let bytes = hex ? Array.from(hex.match(/../g) || [], (h) => parseInt(h, 16)) : []; if (n === 0n) bytes = []; let z = 0; while (z < s.length && s[z] === ALPHA[0]) z++; return new Uint8Array([...new Array(z).fill(0), ...bytes]); };
const b58enc = (u8) => { let n = 0n; for (const b of u8) n = n * 256n + BigInt(b); let o = ''; while (n > 0n) { o = ALPHA[Number(n % 58n)] + o; n /= 58n; } for (const b of u8) { if (b === 0) o = ALPHA[0] + o; else break; } return o; };
const sha256 = async (u8) => new Uint8Array(await crypto.subtle.digest('SHA-256', u8));
const decChecked = async (s) => { const b = b58dec(s); const body = b.slice(0, -4); const chk = (await sha256(await sha256(body))).slice(0, 4); for (let i = 0; i < 4; i++) if (chk[i] !== b[b.length - 4 + i]) throw new Error('checksum_invalid'); return body; };
const encChecked = async (body) => { const chk = (await sha256(await sha256(body))).slice(0, 4); return b58enc(new Uint8Array([...body, ...chk])); };
const hexb = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
const hexs = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
const u32 = (n) => new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
const vl = (u8) => { const l = u8.length; if (l > 192) throw new Error('blob too long'); return new Uint8Array([l, ...u8]); };
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const accId = async (addr) => (await decChecked(addr)).slice(1);
const classic = async (a) => (a && a[0] !== 'r' ? encChecked(cat(new Uint8Array([0]), (await decChecked(a)).slice(1))) : a);
const toNet = async (a, luma) => (luma ? encChecked(cat(new Uint8Array([0x30]), await accId(a))) : a);
function iouAmount(valueStr, curHex, issuerId) {
  let [ip, fp = ''] = valueStr.split('.'); let m = BigInt((ip + fp).replace(/^0+/, '') || '0'); let e = -fp.length;
  if (m === 0n) return cat(hexb('8000000000000000'), hexb(curHex), issuerId);
  while (m < 10n ** 15n) { m *= 10n; e--; } while (m >= 10n ** 16n) { m /= 10n; e++; }
  const v = (1n << 63n) | (1n << 62n) | (BigInt(e + 97) << 54n) | m;
  return cat(hexb(v.toString(16).padStart(16, '0')), hexb(curHex), issuerId);
}
async function serializePayment(t, withSig) {
  const parts = [new Uint8Array([0x12, 0, 0])];
  if (t.NetworkID) parts.push(new Uint8Array([0x21]), u32(t.NetworkID));
  parts.push(new Uint8Array([0x24]), u32(t.Sequence));
  if (t.LastLedgerSequence) parts.push(new Uint8Array([0x20, 0x1b]), u32(t.LastLedgerSequence));
  parts.push(new Uint8Array([0x61]), iouAmount(t.value, t.currency, await accId(t.issuer)));
  parts.push(new Uint8Array([0x68]), hexb((0x4000000000000000n | BigInt(t.Fee)).toString(16).padStart(16, '0')));
  parts.push(new Uint8Array([0x73]), vl(hexb(t.pub)));
  if (withSig) parts.push(new Uint8Array([0x74]), vl(withSig));
  parts.push(new Uint8Array([0x81, 20]), await accId(t.Account), new Uint8Array([0x83, 20]), await accId(t.Destination));
  parts.push(new Uint8Array([0xf9, 0xea, 0x7c]), vl(hexb(t.memoType)), new Uint8Array([0x7d]), vl(hexb(t.memoData)), new Uint8Array([0xe1, 0xf1]));
  return cat(...parts);
}
// ripple ed25519 seed -> keypair
async function edKeys(seed) {
  const raw = await decChecked(seed); // 0x01 0xE1 0x4B prefix + 16 bytes entropy
  if (raw[0] !== 0x01 || raw[1] !== 0xe1 || raw[2] !== 0x4b) throw new Error('reward seed is not an ed25519 seed');
  const entropy = raw.slice(3);
  const priv = new Uint8Array(await crypto.subtle.digest('SHA-512', entropy)).slice(0, 32);
  const pkcs8 = cat(hexb('302e020100300506032b657004220420'), priv);
  const key = await crypto.subtle.importKey('pkcs8', pkcs8, { name: 'Ed25519' }, true, ['sign']);
  const jwk = await crypto.subtle.exportKey('jwk', key);
  const x = Uint8Array.from(atob(jwk.x.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  return { key, pub: 'ED' + hexs(x) };
}
const MAX_REWARD = 100000; // safety cap per swap (UNION)
const NET = {
  XRPL: { rpc: ['https://xrplcluster.com', 'https://s1.ripple.com:51234'], issuer: 'rMYeffeDZeJtMWDM7StFj3hQxpB5KL6hfa', codes: ['556E696F6E436F696E0000000000000000000000', 'UnionCoin', 'UNIONCOIN'], id: null, luma: false },
  LUMA: { rpc: ['https://luma-node.aixalpha.workers.dev', 'https://node.starsky-luma.org', 'https://node.lumanetwork.org'], issuer: 'L2YGdChvLRq8mses2dTB7e89dJXAmobS3t', codes: ['554E494F4E000000000000000000000000000000', 'UNION'], id: 4242, luma: true },
};
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST,GET,OPTIONS' };
const out = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...cors } });
const sig = (n) => { const s = Number(n.toPrecision(15)); return s.toString().includes('e') ? s.toFixed(12).replace(/\.?0+$/, '') : s.toString(); };

async function rpc(net, method, params) {
  let err;
  for (const u of NET[net].rpc) {
    try {
      const r = await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ method, params: [params] }), signal: AbortSignal.timeout(8000) });
      const j = await r.json(); const res = j.result ?? j;
      if (res.status === 'error') { err = new Error(res.error_message || res.error); if (res.error === 'txnNotFound') throw err; continue; }
      return res;
    } catch (e) { err = e; if (/txnNotFound/.test(String(e.message))) throw e; }
  }
  throw err || new Error('node unreachable');
}

// Net change in UNION held by `account`, read from the validated transaction's metadata.
async function unionDelta(meta, account, cfg) {
  let d = 0;
  for (const n of meta.AffectedNodes || []) {
    const x = n.ModifiedNode || n.CreatedNode || n.DeletedNode; if (!x || x.LedgerEntryType !== 'RippleState') continue;
    const fin = x.FinalFields || x.NewFields || {}; const prev = x.PreviousFields || {};
    const hi = fin.HighLimit?.issuer && await classic(fin.HighLimit.issuer), lo = fin.LowLimit?.issuer && await classic(fin.LowLimit.issuer);
    const iss = await classic(cfg.issuer);
    if (!((hi === account && lo === iss) || (lo === account && hi === iss))) continue;
    if (!cfg.codes.includes(fin.Balance?.currency)) continue;
    const sign = lo === account ? 1 : -1;
    const after = Number(fin.Balance.value) * sign;
    const before = (x.CreatedNode ? 0 : prev.Balance ? Number(prev.Balance.value) : Number(fin.Balance.value)) * sign;
    d += after - before;
  }
  return d;
}

async function pay(env, net, dest, amount, hash, code) {
  const cfg = NET[net]; const { key, pub } = await edKeys(env.REWARD_SEED);
  const acct = await rpc(net, 'account_info', { account: await toNet(REWARD_WALLET, cfg.luma), ledger_index: 'current' });
  const fee = await rpc(net, 'fee', {}).catch(() => null);
  const led = await rpc(net, 'ledger_current', {}).catch(() => null);
  const t = {
    Account: REWARD_WALLET, Destination: await classic(dest), currency: code, issuer: await classic(cfg.issuer), value: sig(amount),
    Sequence: acct.account_data.Sequence, Fee: String(Math.max(12, Math.ceil(Number(fee?.drops?.open_ledger_fee ?? 10) * 1.3))), pub,
    LastLedgerSequence: led?.ledger_current_index ? led.ledger_current_index + 20 : 0, NetworkID: cfg.id || 0,
    memoType: hexs(new TextEncoder().encode('union_reward')), memoData: hexs(new TextEncoder().encode(`1% swap reward for ${hash}`)),
  };
  const unsigned = await serializePayment(t, null);
  const signature = new Uint8Array(await crypto.subtle.sign('Ed25519', key, cat(hexb('53545800'), unsigned)));
  const blob = hexs(await serializePayment(t, signature));
  const r = await rpc(net, 'submit', { tx_blob: blob });
  return { result: r.engine_result, message: r.engine_result_message, hash: r.tx_json?.hash };
}

async function claim(env, body) {
  const net = body.network, hash = String(body.hash || '').toUpperCase();
  if (!NET[net] || !/^[0-9A-F]{64}$/.test(hash)) return out({ ok: false, error: 'bad request' }, 400);
  const cfg = NET[net];
  const key = `${net}:${hash}`;
  if (await env.CLAIMS.get(key)) return out({ ok: false, error: 'already claimed' }, 409);
  let t; try { t = await rpc(net, 'tx', { transaction: hash }); } catch { return out({ ok: false, error: 'swap not found on the ledger yet' }, 404); }
  if (!t.validated) return out({ ok: false, error: 'swap not validated yet' }, 425);
  if (t.meta?.TransactionResult !== 'tesSUCCESS') return out({ ok: false, error: 'swap did not succeed' }, 422);
  if (t.TransactionType !== 'OfferCreate') return out({ ok: false, error: 'not a swap' }, 422);
  const acct = await classic(t.Account);
  if (acct === REWARD_WALLET) return out({ ok: true, skipped: 'reward wallet' });
  if (body.account && (await classic(body.account)) !== acct) return out({ ok: false, error: 'wallet mismatch' }, 403);
  const delta = await unionDelta(t.meta, acct, cfg);
  const swapped = Math.abs(delta);
  if (!(swapped > 0)) return out({ ok: true, skipped: 'no UNION moved in this swap', reward: 0 });
  const reward = Math.min(MAX_REWARD, Math.floor(swapped * 0.01 * 1e6) / 1e6);
  if (!(reward > 0)) return out({ ok: true, reward: 0 });
  await env.CLAIMS.put(key, JSON.stringify({ t: Date.now(), acct, reward, state: 'paying' })); // lock first so a repeat can't double-pay
  const code = cfg.codes.find((c) => c.length === 40) || cfg.codes[0];
  try {
    const p = await pay(env, net, acct, reward, hash, code);
    if (!p.result || !(p.result.startsWith('tes') || p.result.startsWith('ter'))) { await env.CLAIMS.delete(key); return out({ ok: false, error: `${p.result}: ${p.message}` }, 502); }
    await env.CLAIMS.put(key, JSON.stringify({ t: Date.now(), acct, reward, state: 'sent', payHash: p.hash }));
    return out({ ok: true, reward, swapped, rewardHash: p.hash });
  } catch (e) { await env.CLAIMS.delete(key); return out({ ok: false, error: String(e.message || e) }, 502); }
}

// ---- donation ledger (KV, prefix don:) ----
const TREASURY = { XRPL: 'rphatRpwXcPAo7CVm46dC78JAQ6kLMqb2M', LUMA: 'LKGEx5eoXpEEofnHpbgyXaMY6oZGBx2wbz' };
const bad = (m, s = 400) => out({ ok: false, error: m }, s);
async function bumpAgg(env, rec) {
  const agg = JSON.parse((await env.CLAIMS.get('agg')) || '{}');
  const a = ((agg[rec.net] ||= {})[rec.method] ||= {})[rec.status] ||= { n: 0, amount: 0 };
  a.n += 1; a.amount = Math.round((a.amount + rec.amount) * 1e6) / 1e6;
  if (rec.recurring) agg[rec.net].recurring = (agg[rec.net].recurring || 0) + 1;
  agg.updated = Date.now();
  await env.CLAIMS.put('agg', JSON.stringify(agg));
}
async function donate(env, b) {
  const net = b.network; if (!NET[net]) return bad('bad network');
  const donor = String(b.donor || ''); if (!/^[A-Za-z0-9_-]{6,64}$/.test(donor)) return bad('bad donor id');
  const method = b.method; if (method !== 'XRP' && method !== 'PayPal') return bad('bad method');
  const recurring = !!b.recurring;
  if (recurring && method !== 'XRP') return bad('Recurring gifts are XRP/LUMA only. PayPal is one-time.');
  let amount = Number(b.amount);
  const rec = { id: Math.random().toString(36).slice(2, 10), t: Date.now(), net, donor, method, recurring, planId: b.planId ? String(b.planId).slice(0, 32) : undefined, verified: false, status: method === 'PayPal' ? 'pending' : 'pledged' };
  const hash = String(b.hash || '').toUpperCase();
  if (method === 'XRP' && hash) {
    if (!/^[0-9A-F]{64}$/.test(hash)) return bad('bad transaction hash');
    if (await env.CLAIMS.get(`donhash:${net}:${hash}`)) return bad('that transaction is already recorded', 409);
    let t; try { t = await rpc(net, 'tx', { transaction: hash }); } catch { return bad('transaction not found on the ledger yet', 404); }
    if (!t.validated) return bad('transaction not validated yet', 425);
    if (t.meta?.TransactionResult !== 'tesSUCCESS' || t.TransactionType !== 'Payment') return bad('not a successful payment', 422);
    if ((await classic(t.Destination)) !== (await classic(TREASURY[net]))) return bad('payment was not sent to the foundation treasury', 422);
    const d = t.meta.delivered_amount ?? t.Amount;
    if (typeof d !== 'string') return bad('only native-coin gifts can be verified', 422);
    amount = Number(d) / 1e6; rec.verified = true; rec.status = 'confirmed'; rec.hash = hash; rec.from = t.Account;
    await env.CLAIMS.put(`donhash:${net}:${hash}`, rec.id);
  }
  if (!(amount > 0 && amount <= 1e9)) return bad('bad amount');
  rec.amount = amount;
  await env.CLAIMS.put(`don:${donor}:${String(rec.t).padStart(13, '0')}:${rec.id}`, JSON.stringify(rec));
  await bumpAgg(env, rec);
  return out({ ok: true, record: rec });
}
async function listDonations(env, donor) {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(donor || '')) return bad('bad donor id');
  const l = await env.CLAIMS.list({ prefix: `don:${donor}:`, limit: 1000 });
  const keys = l.keys.slice(-100).reverse();
  const records = (await Promise.all(keys.map((k) => env.CLAIMS.get(k.name)))).filter(Boolean).map((x) => JSON.parse(x));
  const totals = {};
  for (const r of records) { const k = `${r.net}:${r.method}:${r.status}`; const x = (totals[k] ||= { n: 0, amount: 0 }); x.n++; x.amount = Math.round((x.amount + r.amount) * 1e6) / 1e6; }
  return out({ ok: true, records, totals });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const u = new URL(req.url);
    if (u.pathname === '/health') return out({ ok: true, wallet: REWARD_WALLET });
    if (u.pathname === '/claim' && req.method === 'POST') { try { return await claim(env, await req.json()); } catch (e) { return out({ ok: false, error: String(e.message || e) }, 500); } }
    if (u.pathname === '/donation' && req.method === 'POST') { try { return await donate(env, await req.json()); } catch (e) { return bad(String(e.message || e), 500); } }
    if (u.pathname === '/donations' && req.method === 'GET') { try { return await listDonations(env, u.searchParams.get('donor')); } catch (e) { return bad(String(e.message || e), 500); } }
    if (u.pathname === '/stats' && req.method === 'GET') return out({ ok: true, stats: JSON.parse((await env.CLAIMS.get('agg')) || '{}') });
    return out({ ok: false, error: 'not found' }, 404);
  },
};

export { serializePayment, edKeys, cat, hexb, hexs };
