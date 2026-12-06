import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'fs';
import { GUIDE } from './guide';
import { WHITEPAPER } from './whitepaper';
import { Sheet, PW, PH } from './DocSheet';

fs.mkdirSync('/tmp/docs', { recursive: true });
for (const d of [GUIDE, WHITEPAPER]) {
  const body = d.pages.map((p, i) => renderToStaticMarkup(<Sheet doc={d} page={p} n={i + 1} />)).map(h => `<div class="pg">${h}</div>`).join('');
  fs.writeFileSync(`/tmp/docs/${d.id}.html`, `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:'JetBrains Mono';font-weight:400 800;src:url(file:///home/claude/unioncoin/node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2)}@page{size:${PW}px ${PH}px;margin:0}html,body{margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}.pg{width:${PW}px;height:${PH}px;page-break-after:always;overflow:hidden}table{page-break-inside:avoid}</style>${body}`);
}
console.log('html ok');
