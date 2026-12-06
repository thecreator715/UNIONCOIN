import { useEffect } from 'react';
import { useChain } from './ChainContext';

// Same trick LoveCoin uses: on LUMA every "XRP / XRPL / Xaman" mention in the UI is re-labelled for LUMA / Starsky,
// so every existing page works on LUMA without a second copy. Anything marked data-keep-chain is left untouched.
const RULES: [RegExp, string][] = [
  [/\bXRP Ledger\b/g, 'LUMA Network'],
  [/\bXRPL\b/g, 'LUMA'],
  [/\bXRPSCAN\b/gi, 'LUMA SCAN'],
  [/\bXRP\b/g, 'LUMA'],
  [/\bXaman\b/g, 'Starsky'],
];
const TEST = /XRP|Xaman/i;
const rewrite = (s: string) => RULES.reduce((acc, [re, to]) => acc.replace(re, to), s);
const kept = (el: Element | null) => !!el?.closest('[data-keep-chain],script,style,textarea,input,code[data-raw]');

function walk(node: Node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const v = node.nodeValue || '';
    if (TEST.test(v) && !kept((node as Text).parentElement)) {
      const n = rewrite(v);
      if (n !== v) node.nodeValue = n;
    }
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as Element;
  if (kept(el)) return;
  for (const a of ['placeholder', 'title', 'aria-label']) {
    const v = el.getAttribute(a);
    if (v && TEST.test(v)) { const n = rewrite(v); if (n !== v) el.setAttribute(a, n); }
  }
  if (el.tagName === 'A') {
    const href = el.getAttribute('href') || '';
    const m = /^https:\/\/(?:www\.)?xrpscan\.com\/(.*)$/.exec(href);
    if (m) el.setAttribute('href', `https://lumanetwork.org/${m[1]}`);
  }
  el.childNodes.forEach(walk);
}

export const ChainTextRewriter: React.FC = () => {
  const { isLuma } = useChain();
  useEffect(() => {
    if (!isLuma) return;
    const root = document.getElementById('root');
    if (!root) return;
    walk(root);
    let scheduled = false;
    const queue = new Set<Node>();
    const flush = () => { scheduled = false; queue.forEach((n) => { if (n.isConnected) walk(n); }); queue.clear(); };
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'characterData' || m.type === 'attributes') queue.add(m.target);
        else m.addedNodes.forEach((n) => queue.add(n));
      }
      if (!scheduled) { scheduled = true; requestAnimationFrame(flush); }
    });
    mo.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'href'] });
    return () => mo.disconnect();
  }, [isLuma]);
  return null;
};
