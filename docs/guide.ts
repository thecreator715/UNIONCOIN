import { DocDef } from './types';

export const GUIDE: DocDef = {
  id: 'guide', theme: 'dark', file: 'UnionCoin-Product-Guide.pdf', label: 'Product Guide', version: 'Edition 1.0 · December 2026',
  title: 'UnionCoin Product Guide', subtitle: 'Everything inside the UnionCoin app, and what UNION is, explained page by page.',
  pages: [
    { kind: 'cover', title: 'UnionCoin Product Guide', kicker: 'Humanitarian blockchain · XRPL + LUMA', blocks: [
      { t: 'lead', x: 'Everything inside the UnionCoin app, and what UNION is, explained page by page.' },
      { t: 'stats', x: [['Mission', 'Zero hunger'], ['Networks', 'XRPL + LUMA'], ['Pages', '22'], ['Custody', 'Non-custodial']] },
    ] },
    { title: 'Contents', blocks: [
      { t: 'lead', x: 'A tour of the whole app, from what UNION is to how a swap is signed.' },
      { t: 'toc' },
    ] },
    { kicker: 'Part 1 · Foundations', title: 'What is UNION?', toc: true, blocks: [
      { t: 'lead', x: 'UnionCoin is a humanitarian token. UNION is the same token on the LUMA network. Together they power a transparent, on-ledger way to give, to organize relief, and to be recognised for it.' },
      { t: 'p', x: 'Traditional charity loses time and money to layers of administration. UnionCoin replaces those layers with a public ledger. A donor can see where a gift went. A local organizer, called a Hero, can run a mission directly. Anyone with a smartphone can take part, with no bank account needed.' },
      { t: 'cards', x: [['On XRPL', 'The token is named UnionCoin and is issued on the XRP Ledger, a fast, low-fee public ledger with a global wallet and exchange network.'], ['On LUMA', 'The token is named UNION and is issued on the LUMA network, an XRPL-protocol chain with ledgers closing every few seconds.'], ['One mission', 'Both are the same humanitarian project. The app switches between them with one toggle, and the two are bridged 1:1.'], ['Not an investment pitch', 'UNION is a community and giving token. Nothing in this guide promises a price, a yield or a return.']] },
      { t: 'callout', tone: 'info', title: 'Naming', x: 'UnionCoin on XRPL and UNION on LUMA are separate issuances that represent the same project. This guide says "UNION" when talking about both.' },
    ] },
    { kicker: 'Part 1 · Foundations', title: 'Mission and vision', toc: true, blocks: [
      { t: 'h3', x: 'Mission' },
      { t: 'p', x: 'To end systemic hunger and deliver essentials to children and families in need by making giving instant, borderless and fully traceable.' },
      { t: 'h3', x: 'Vision' },
      { t: 'p', x: 'A world where a donation reaches a hungry child as quickly as a text message, and where anyone can verify it. UnionCoin aims to become a leading charitable cryptocurrency: a community-run humanitarian network spanning multiple chains, with Heroes in every city and an impact record that is open to the public.' },
      { t: 'h3', x: 'Principles' },
      { t: 'cards', cols: 3, x: [['Radical transparency', 'Every gift and deployment is recorded on-ledger.'], ['Direct impact', 'No middlemen between donor and recipient.'], ['Non-profit by design', 'Ecosystem growth is meant to fund the mission.'], ['Open to everyone', 'A smartphone is enough.'], ['Fast and cheap', 'Ledgers close in seconds; fees are fractions of a cent.'], ['Community-led', 'Heroes shape which missions get built.']] },
    ] },
    { kicker: 'Part 1 · Foundations', title: 'How giving works', toc: true, blocks: [
      { t: 'lead', x: 'Every gift follows the same four steps, whichever way it is sent.' },
      { t: 'steps', x: [['Give', 'Send XRP, LUMA or PayPal, or start a monthly plan.'], ['Record', 'The gift is logged with its network, amount and time and can be checked on the ledger explorer.'], ['Deploy', 'Funds are routed to deployments and relief drives.'], ['Reward', 'Donors earn UnionCoin, XP and credentials.']] },
      { t: 'h3', x: 'Ways to give' },
      { t: 'table', h: ['Method', 'Best for', 'Notes'], r: [['XRP or LUMA', 'Direct on-chain gifts', 'Sent to the foundation treasury address shown on the Charity page'], ['PayPal', 'One-time gifts without a wallet', 'Opens PayPal with the amount prefilled'], ['Monthly plan (Stripe)', 'Steady recurring support', 'Each dollar provides one essential item; plans are tracked in the app']] },
      { t: 'callout', tone: 'info', title: 'No wallet required', x: 'A crypto wallet is only needed to receive UnionCoin rewards. The Wallet page can create one for you in seconds.' },
    ] },
    { kicker: 'Part 1 · Foundations', title: 'Two networks, one toggle', toc: true, blocks: [
      { t: 'p', x: 'The XRPL / LUMA switch in the top bar changes the whole app between the two chains: the colours, the explorer, the node it reads from, the token symbol and the wallet addresses. XRPL uses the blue and indigo theme. LUMA uses purple and orange.' },
      { t: 'table', h: ['', 'UnionCoin on XRPL', 'UNION on LUMA'], r: [['Native coin', 'XRP', 'LUMA'], ['Address style', 'Starts with r', 'Starts with L'], ['Explorer', 'XRPScan', 'LUMA Scan'], ['Wallet app', 'Xaman and others', 'Starsky'], ['Token issuer', 'rMYeffeDZeJtMWDM7StFj3hQxpB5KL6hfa', 'L2YGdChvLRq8mses2dTB7e89dJXAmobS3t']] },
      { t: 'p', x: 'LUMA addresses use the same account bytes as XRPL addresses with a different prefix, so one seed can produce a matching r address and L address. The app signs transactions locally, so the seed never leaves your device.' },
      { t: 'callout', tone: 'warn', title: 'Live data only', x: 'Balances, pools, order books and activity are read from the chain. If a node is offline the app shows a dash, never made-up numbers.' },
    ] },
    { kicker: 'Part 2 · The pages', title: 'About and Overview', toc: true, blocks: [
      { t: 'h3', x: 'About (home page)' },
      { t: 'p', x: 'The app opens on About: mission, vision, how giving works, the charity programmes, both networks with their issuer addresses, principles and a short FAQ. It is the best single page to share with someone new.' },
      { t: 'h3', x: 'Overview' },
      { t: 'p', x: 'Your personal dashboard. It summarises your impact and giving activity, shows your level and progress to the next one, and has a Mission control panel for live deployments.' },
      { t: 'kv', x: [['Quick impact', 'Totals for your gifts'], ['Giving activity', 'A chart of what you have given and how'], ['Mission control', 'Live deployments and your next level']] },
    ] },
    { kicker: 'Part 2 · The pages', title: 'Charity', toc: true, blocks: [
      { t: 'p', x: 'The Charity page is where one-time gifts are made. Pick an amount and a method, review the summary, then send.' },
      { t: 'cards', x: [['Impact config', 'Choose the amount and the payment method (PayPal, XRP, LUMA or token).'], ['Foundation treasury', 'The verified treasury address for the active network, with copy and explorer links.'], ['Good to know', 'Security note, how recurring gifts are tracked, and what each gift earns.'], ['Receipt log', 'Every gift is recorded with network, amount and time.']] },
      { t: 'callout', tone: 'warn', title: 'Verify the address', x: 'Always check that the treasury address you are paying matches the one shown on the About and Charity pages for the network you are on.' },
    ] },
    { kicker: 'Part 2 · The pages', title: 'Deployments', toc: true, blocks: [
      { t: 'p', x: 'Deployments are community missions: food drives, supply runs and relief efforts that Heroes create, fund and run on the ground. The page lists live deployments and lets a Hero define a new one.' },
      { t: 'steps', x: [['Define', 'State the objective of the mission.'], ['Localize', 'Say where it will happen.'], ['Mobilize', 'Rally the UnionCoin network behind it.'], ['Fund', 'Donors can give to a specific deployment from its profile.']] },
      { t: 'p', x: 'Each deployment has a profile page showing its progress and the ways to support it.' },
    ] },
    { kicker: 'Part 2 · The pages', title: 'Monthly Donations', toc: true, blocks: [
      { t: 'p', x: 'A steady monthly pledge builds the most impact. The pledge calculator shows what a pledge provides before you commit.' },
      { t: 'kv', x: [['Pledge', 'Choose a monthly dollar amount'], ['Impact', 'Each dollar provides one essential item for a child'], ['Reward', 'Pledges earn UnionCoin, shown in the calculator'], ['Tracking', 'Active plans, total pledged and next bill are shown on the page']] },
      { t: 'callout', tone: 'info', x: 'Monthly plans are handled through Stripe. Review or pause them from the Monthly Donations page.' },
    ] },
    { kicker: 'Part 2 · The pages', title: 'Become a Hero and Help Me', toc: true, blocks: [
      { t: 'h3', x: 'Become a Hero' },
      { t: 'p', x: 'Heroes are the backbone of the impact ecosystem: local leaders who organize drives and humanitarian missions. Applying takes two steps. The final step saves your details to a local file and opens your email client to send the application to Mission Control.' },
      { t: 'h3', x: 'Help Me' },
      { t: 'p', x: 'For people who need support. Help Me points to food, shelter and help near you, so the app serves the people the mission is for, not only the people giving.' },
    ] },
    { kicker: 'Part 2 · The pages', title: 'Credentials', toc: true, blocks: [
      { t: 'p', x: 'Credentials are badges and levels that record your lifetime impact. Every badge represents a verified impact event. Your credentials determine your standing in the UnionCoin community.' },
      { t: 'table', h: ['Badge', 'How to earn it'], r: [['First Donor', 'Make your first donation'], ['Union Hero', 'Contribute over 1,000 UnionCoin to the ecosystem'], ['Volunteer Pro', 'Take part in a local community event'], ['Master Philanthropist', 'Donate to 5 different charities'], ['Early Adopter', 'Join in the first year'], ['Global Impact', 'Support an international relief effort']] },
      { t: 'p', x: 'Levels rise with XP. Fiat and stable-value gifts earn one XP per unit given, and every 100 XP is one level.' },
    ] },
    { kicker: 'Part 3 · Wallet and markets', title: 'Wallet', toc: true, blocks: [
      { t: 'p', x: 'The Wallet page is your self-custody wallet for both chains. Everything else in the Markets group (Portfolio, Trade & Swap, pools) signs with the wallet you select here.' },
      { t: 'cards', x: [['Generate', 'Create a new wallet using either secp256k1 or ed25519 keys.'], ['Import', 'Paste an existing seed that starts with s. A matching address is derived for the active network.'], ['Balances', 'Live native and UNION balances read from the node.'], ['Manage', 'Show or hide the seed, copy it, export it to a file, open the explorer or remove the wallet.']] },
      { t: 'callout', tone: 'warn', title: 'Back up your seed', x: 'Anyone with your seed controls the wallet. Wallets are stored in this browser only, so clearing browser data removes them. A new account needs a small amount of XRP or LUMA to activate.' },
      { t: 'p', x: 'To hold UNION, add a trustline to the token issuer, then fund the account. The Receive panel on the Wallet page shows the issuer address to copy.' },
    ] },
    { kicker: 'Part 3 · Wallet and markets', title: 'Wallet activity', toc: true, blocks: [
      { t: 'p', x: 'Below the pools panel, Wallet activity lists the transactions of the selected wallet, newest first, on the active chain.' },
      { t: 'cards', x: [['Tagged rows', 'Each row is tagged Sent, Received, Swap, Pool, Trustline or other, with amounts and time.'], ['Filters', 'Show All, In, Out, Swaps or Pools.'], ['Load older', 'Page back through the full history.'], ['Failures', 'A failed transaction shows its result code.']] },
      { t: 'h3', x: 'Transaction details' },
      { t: 'p', x: 'Click any row to open an explorer-style detail view: result and validation, full hash, ledger and time, from and to, amounts and delivered amount, offer terms for swaps, LP tokens, network fee, sequence, flags and decoded memos. A balance changes table shows exactly what moved in and out of this wallet, and a raw JSON toggle and explorer link are one click away.' },
    ] },
    { kicker: 'Part 3 · Wallet and markets', title: 'Portfolio', toc: true, blocks: [
      { t: 'p', x: 'Portfolio shows your UNION across both chains at once, read live from the XRP Ledger and LUMA for the wallets saved on the Wallet page.' },
      { t: 'cards', x: [['Total UNION', 'A single total, split into XRPL and LUMA holdings, with a progress ring to the next holder tier.'], ['Chain cards', 'For each chain: native balance, UNION balance, trustline status, short address and explorer link, plus a live status.'], ['KPI row', 'UNION on each chain, native balances, trustlines set out of two, gifts given, badges and level.'], ['Tools', 'Refresh, copy both addresses, or export the portfolio as a file.']] },
      { t: 'callout', tone: 'info', x: 'Holder tiers (Seed, Sprout, Bloom, Guardian, Champion) are the app\'s own recognition levels. They are not an on-chain rule.' },
    ] },
    { kicker: 'Part 3 · Wallet and markets', title: 'Trade & Swap', toc: true, blocks: [
      { t: 'p', x: 'Swap UNION against the native coin, and on LUMA against LOVE, BONSAI and AIX. Swaps are signed in the page with the wallet you chose on the Wallet page. There is no hand-off to another app.' },
      { t: 'cards', cols: 3, x: [['Left: order book', 'Sells in red, a spread card, and buys in green.'], ['Centre: swap', 'The large middle panel. Choose a pair, enter an amount, review the estimates, and swap.'], ['Right: pool', 'Pool balances, your LP tokens, your share and your position.']] },
      { t: 'h3', x: 'Estimates before you sign' },
      { t: 'kv', x: [['Expected and minimum received', 'Minimum reflects your slippage setting (0.5%, 1% or 3%)'], ['Spot and execution price', 'The pool price and the price your size would get'], ['Price impact and pool share', 'How much your trade moves the pool'], ['Pool fee and network fee', 'Both shown in advance'], ['Route', 'AMM pool plus order book']] },
      { t: 'p', x: 'A warning appears when price impact is high or when your slippage is lower than the impact, because the swap would likely be refused.' },
    ] },
    { kicker: 'Part 3 · Wallet and markets', title: 'How a swap is signed', toc: true, blocks: [
      { t: 'steps', x: [['Check', 'Balances and, for the token you receive, whether a trustline exists. If not, one is added first.'], ['Sign', 'The transaction is signed locally with your wallet key.'], ['Submit', 'It is sent to the active chain.'], ['Confirm', 'The app waits for ledger validation, then refreshes balances.']] },
      { t: 'p', x: 'The swap is an immediate-or-cancel offer. It crosses the AMM pool and the order book at the best available price, and anything that cannot fill at your price limit is cancelled instead of left resting. If nothing can fill, nothing is swapped and you only pay the small network fee.' },
      { t: 'callout', tone: 'info', title: 'Process pop-up', x: 'A centred pop-up shows each step as it happens, including on mobile, and ends with the result and a link to the transaction.' },
    ] },
    { kicker: 'Part 3 · Wallet and markets', title: 'Liquidity pools', toc: true, blocks: [
      { t: 'p', x: 'Pools are on-ledger automated market makers (AMMs). Anyone can add liquidity and earn a share of the pool\'s trading fee. The Trade & Swap page lists every UNION pool, and the Wallet page can manage all pools.' },
      { t: 'cards', x: [['Create', 'Open a new pool by depositing both assets. The ratio you enter sets the starting price. A creation fee of one owner reserve is burned.'], ['Deposit', 'Add both assets, or one asset only, in any custom amount, with a Max button.'], ['Withdraw', 'Take out a percentage, an exact LP amount, or only one of the two assets.'], ['Position', 'See your LP tokens, total LP tokens, your share and what your share is worth on each side.']] },
      { t: 'callout', tone: 'warn', title: 'Know the risks', x: 'Providing liquidity can lose value compared with simply holding the assets, especially when prices move. A single-asset deposit or withdrawal pays the pool fee.' },
    ] },
    { kicker: 'Part 3 · Wallet and markets', title: '1% UNION swap reward', toc: true, blocks: [
      { t: 'p', x: 'Every swap that moves UNION earns a reward of 1% of the UNION swapped, buy or sell, paid in UNION from the foundation reward wallet.' },
      { t: 'steps', x: [['Swap', 'Your swap is confirmed on the ledger.'], ['Claim', 'The app sends the swap\'s transaction hash to the reward service.'], ['Verify', 'The service reads the validated transaction from the chain and works out the UNION that actually moved.'], ['Pay', 'It sends 1% to your wallet, once per swap.']] },
      { t: 'kv', x: [['Cap', 'A safety cap applies to each reward'], ['Repeat claims', 'Refused: each swap can be claimed once'], ['Reward wallet', 'Swaps made with the reward wallet itself earn nothing'], ['Keys', 'The reward key is held only as a server secret, never in the app']] },
      { t: 'callout', tone: 'info', x: 'If the reward service is unreachable, your swap still completes and the pop-up says the reward was not sent.' },
    ] },
    { kicker: 'Part 4 · Network', title: 'Market and network pages', toc: true, blocks: [
      { t: 'h3', x: 'Market' },
      { t: 'p', x: 'Real on-ledger data from the active chain. A dash means the node has nothing to report yet. Nothing on this page is simulated.' },
      { t: 'h3', x: 'UNION Network' },
      { t: 'p', x: 'How to receive, hold, donate and trade UNION, and how to bridge between chains. Bridging is 1:1: pay the bridge wallet on one chain with a memo that names your address on the other. The default fee is 1%, and you need a UNION trustline on the destination first.' },
      { t: 'h3', x: 'LUMA Network' },
      { t: 'p', x: 'An XRPL-protocol chain with its own native token, three-to-five second ledgers and minimal fees. This page covers the network, its nodes and the tokens issued on it.' },
    ] },
    { kicker: 'Part 5 · Reference', title: 'Security and safety', toc: true, blocks: [
      { t: 'cards', x: [['Self-custody', 'Wallet seeds are generated and kept in your browser. Transactions are signed locally.'], ['Seed hygiene', 'Never share your seed. Export a backup and store it offline.'], ['Verify addresses', 'Check the treasury and issuer addresses against this guide and the About page.'], ['Test first', 'Try a small amount before a large one, especially for swaps and pools.']] },
      { t: 'callout', tone: 'warn', title: 'Not financial advice', x: 'This guide describes how the app works. It is not investment, legal or tax advice. Digital assets can lose value.' },
    ] },
    { kicker: 'Part 5 · Reference', title: 'Key addresses and glossary', toc: true, blocks: [
      { t: 'table', h: ['Item', 'Value'], r: [['UnionCoin issuer (XRPL)', 'rMYeffeDZeJtMWDM7StFj3hQxpB5KL6hfa'], ['UNION issuer (LUMA)', 'L2YGdChvLRq8mses2dTB7e89dJXAmobS3t'], ['Treasury / bridge wallet (XRPL)', 'rphatRpwXcPAo7CVm46dC78JAQ6kLMqb2M'], ['Treasury (LUMA)', 'LKGEx5eoXpEEofnHpbgyXaMY6oZGBx2wbz'], ['LUMA bridge vault', 'Ld7JeXL2eu3u41BjmPgJaovX2oUkgggxxT']] },
      { t: 'table', h: ['Term', 'Meaning'], r: [['Trustline', 'Permission to hold a token from a given issuer'], ['AMM', 'Automated market maker: a pool that sets prices from its balances'], ['LP token', 'Receipt for your share of a pool'], ['Slippage', 'How far the price may move before your swap is cancelled'], ['Price impact', 'How much your own trade moves the price'], ['Seed', 'The secret that controls a wallet']] },
    ] },
  ],
};
