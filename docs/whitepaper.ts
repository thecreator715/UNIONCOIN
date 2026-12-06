import { DocDef } from './types';

export const WHITEPAPER: DocDef = {
  id: 'whitepaper', theme: 'dark', file: 'UnionCoin-White-Paper.pdf', label: 'White Paper', version: 'Version 1.0 · December 2026',
  title: 'UnionCoin White Paper', subtitle: 'A transparent, on-ledger network for humanitarian giving.',
  pages: [
    { kind: 'cover', title: 'UnionCoin White Paper', kicker: 'A BONSAI Finance & Equity initiative', blocks: [
      { t: 'lead', x: 'A transparent, on-ledger network for humanitarian giving, built on the XRP Ledger and LUMA.' },
      { t: 'stats', x: [['Version', '1.0'], ['Ledgers', 'XRPL · LUMA'], ['Model', 'Non-custodial'], ['Focus', 'Hunger relief']] },
    ] },
    { title: 'Contents', blocks: [{ t: 'toc' }] },
    { kicker: '1', title: 'Abstract', toc: true, blocks: [
      { t: 'lead', x: 'UnionCoin is a humanitarian token and application suite that lets anyone give, organise relief and be recognised for doing so, with every step recorded on a public ledger.' },
      { t: 'p', x: 'Charitable giving is slow, opaque and expensive to administer. Donors rarely see what happens after a gift, and local organisers who know their communities best often lack funding rails. UnionCoin combines a token issued on the XRP Ledger (UnionCoin) and on the LUMA network (UNION), a bridge between them, an on-ledger exchange and liquidity layer, and an application that ties giving to verifiable credentials.' },
      { t: 'p', x: 'This paper describes the problem, the design of the token and application, how trading, liquidity and rewards work, the security model, and the risks. It describes the system as built today and states plainly where something is an intended direction and not a commitment.' },
    ] },
    { kicker: '2', title: 'The problem', toc: true, blocks: [
      { t: 'cards', x: [['Opacity', 'Donors typically cannot trace a gift from payment to the child or family it helped.'], ['Overhead', 'Intermediaries and processing layers take a share before aid is delivered.'], ['Delay', 'Cross-border transfers can take days and carry high fees, which hurts emergency response.'], ['Exclusion', 'Billions of people have a phone but no bank account, so they cannot easily give or receive.']] },
      { t: 'p', x: 'Public ledgers address the first three directly: records are open, settlement takes seconds, and fees are small. A phone-based wallet addresses the fourth. What has been missing is a coherent product that links these properties to everyday giving and local, accountable organisers.' },
    ] },
    { kicker: '3', title: 'Vision and mission', toc: true, blocks: [
      { t: 'h3', x: 'Mission' },
      { t: 'p', x: 'To end systemic hunger and deliver essentials to children and families in need by making giving instant, borderless and traceable.' },
      { t: 'h3', x: 'Vision' },
      { t: 'p', x: 'A community-run humanitarian network across multiple chains, with Heroes in every city, an open impact record, and a token whose growth is designed to fund the mission.' },
      { t: 'h3', x: 'Design principles' },
      { t: 'ul', x: ['Transparency by default: gifts and deployments are recorded on-ledger.', 'Non-custodial: users hold their own keys; the app never holds user funds.', 'Low friction: seconds to settle, cents to send, a phone to start.', 'Honest framing: no promise of price, yield or return.'] },
    ] },
    { kicker: '4', title: 'Token design', toc: true, blocks: [
      { t: 'p', x: 'UNION exists as two issued assets that represent one project. Each is a standard issued currency on its ledger, held through a trustline, with no smart-contract layer to exploit.' },
      { t: 'table', h: ['', 'XRP Ledger', 'LUMA'], r: [['Asset name', 'UnionCoin', 'UNION'], ['Issuer', 'rMYeffeDZeJtMWDM7StFj3hQxpB5KL6hfa', 'L2YGdChvLRq8mses2dTB7e89dJXAmobS3t'], ['Native coin', 'XRP', 'LUMA'], ['Genesis supply', 'See ledger', '50,000,000,000 UNION']] },
      { t: 'callout', tone: 'info', title: 'Verify on-ledger', x: 'Supply, issuer settings and holders are public. Readers should verify them on a ledger explorer and not rely on this paper alone.' },
    ] },
    { kicker: '5', title: 'Architecture', toc: true, blocks: [
      { t: 'cards', x: [['Ledgers', 'XRPL and LUMA provide settlement, trustlines, the order book and native AMM pools.'], ['Client app', 'A browser application that creates wallets, signs transactions locally and reads live ledger data.'], ['Bridge', 'A 1:1 bridge between the two chains, driven by memos on payments.'], ['Reward service', 'A small serverless service that verifies swaps on-chain and pays rewards.']] },
      { t: 'p', x: 'The application has no backend that holds user keys. Wallet seeds are generated and stored in the user\'s browser, and every transaction is signed on the device before submission to a public node.' },
    ] },
    { kicker: '6', title: 'Giving and transparency', toc: true, blocks: [
      { t: 'p', x: 'Donors can give in XRP, LUMA, through PayPal, or with a monthly plan. Gifts are recorded with network, amount and time. On-chain gifts can be verified by anyone through the ledger explorer, and the treasury addresses are published in the app.' },
      { t: 'table', h: ['Channel', 'Settlement', 'Verifiable on-ledger'], r: [['XRP / LUMA', 'Seconds', 'Yes'], ['PayPal', 'Standard card or account rails', 'No, recorded in the app'], ['Monthly plan', 'Recurring via Stripe', 'No, recorded in the app']] },
      { t: 'p', x: 'Monthly pledges are framed in impact terms: each dollar provides one essential item, and pledges earn UnionCoin as a thank-you.' },
    ] },
    { kicker: '7', title: 'Heroes and Deployments', toc: true, blocks: [
      { t: 'p', x: 'Heroes are local organisers who apply through the app. A Hero can define a Deployment: an objective, a location and a call to the network. Deployments have public profiles where donors can follow progress and give to a specific mission.' },
      { t: 'steps', x: [['Apply', 'A two-step application is exported and sent to Mission Control.'], ['Define', 'State the objective and place of the mission.'], ['Mobilise', 'Publish it to the network.'], ['Report', 'Progress is shown on the deployment page.']] },
    ] },
    { kicker: '8', title: 'Credentials', toc: true, blocks: [
      { t: 'p', x: 'Credentials turn giving into a record of lifetime impact. Badges mark verified events, and levels rise with experience points earned from giving. Credentials are intended to determine a member\'s weight in future community decisions.' },
      { t: 'table', h: ['Badge', 'Requirement'], r: [['First Donor', 'First donation'], ['Union Hero', 'Over 1,000 UnionCoin contributed'], ['Volunteer Pro', 'Take part in a community event'], ['Master Philanthropist', 'Donate to 5 charities'], ['Early Adopter', 'Join in the first year'], ['Global Impact', 'Support an international relief effort']] },
      { t: 'callout', tone: 'info', x: 'Credential-weighted governance is planned, not yet live. See section 12.' },
    ] },
    { kicker: '9', title: 'Trading and liquidity', toc: true, blocks: [
      { t: 'p', x: 'UNION trades against each chain\'s native coin, and on LUMA against other tokens, using the ledger\'s own order book and automated market maker (AMM) pools. The app provides one screen for the order book, the swap and the pool.' },
      { t: 'h3', x: 'Swaps' },
      { t: 'p', x: 'A swap is a single immediate-or-cancel offer signed by the user. It crosses AMM liquidity and resting orders at the best price available, and any part that cannot fill at the limit is cancelled. Before signing, the app shows expected and minimum received, spot and execution price, price impact, pool fee and network fee.' },
      { t: 'h3', x: 'Pools' },
      { t: 'p', x: 'Anyone can create a pool, deposit both or one asset, and withdraw by percentage, LP amount or single asset. Liquidity providers earn the pool\'s trading fee and carry impermanent-loss risk.' },
    ] },
    { kicker: '10', title: 'Swap rewards', toc: true, blocks: [
      { t: 'p', x: 'To encourage liquidity and use, a swap that moves UNION earns a reward of 1% of the UNION swapped, in either direction, paid in UNION from the foundation reward wallet.' },
      { t: 'steps', x: [['Swap', 'The user\'s swap validates on-ledger.'], ['Claim', 'The app submits the transaction hash to the reward service.'], ['Verify', 'The service reads the validated transaction and computes the UNION actually moved.'], ['Pay', 'It pays 1% to the swapper once; repeat claims are refused.']] },
      { t: 'p', x: 'The reward key lives only as a server-side secret. A per-claim cap applies, and swaps made by the reward wallet itself earn nothing. The programme is funded by the foundation and may be changed or ended; it is not a guaranteed yield.' },
    ] },
    { kicker: '11', title: 'Bridge', toc: true, blocks: [
      { t: 'p', x: 'UNION can move between XRPL and LUMA at 1:1. A user sends the token to the bridge wallet on the source chain with a memo naming the destination address; the equivalent amount is released on the other chain. The default fee is 1%, and the destination account needs a UNION trustline first.' },
      { t: 'kv', x: [['Rate', '1:1'], ['Fee', '1% default'], ['Memo type', 'luma-bridge'], ['Prerequisite', 'Destination trustline']] },
      { t: 'callout', tone: 'warn', title: 'Operational trust', x: 'The bridge is operated by the foundation. Users trust its operator to release funds correctly. Bridge only amounts you are prepared to have delayed, and test with a small amount first.' },
    ] },
    { kicker: '12', title: 'Governance (planned)', toc: true, blocks: [
      { t: 'p', x: 'The intended direction is a UnionCoin DAO in which members\' credentials determine their voting weight, so that long-term contributors have more say than short-term traders. No on-chain governance is live today, and the mechanism, scope and timing remain to be decided.' },
      { t: 'callout', tone: 'info', title: 'Not a commitment', x: 'This section describes intent. Governance details will be published separately before any vote is held.' },
    ] },
    { kicker: '13', title: 'Security and risks', toc: true, blocks: [
      { t: 'h3', x: 'Security model' },
      { t: 'ul', x: ['Keys are generated and stored in the user\'s browser; transactions are signed locally.', 'The reward service verifies swaps from the ledger and never trusts client-supplied amounts.', 'Treasury and issuer addresses are published for verification.'] },
      { t: 'h3', x: 'Risks' },
      { t: 'ul', x: ['Market risk: the token can lose all value, and liquidity may be thin.', 'Smart-pool risk: impermanent loss and price impact when providing liquidity or trading.', 'Key risk: losing a seed means losing the wallet; browser storage can be cleared.', 'Bridge and reward-wallet risk: both depend on operator-held keys.', 'Network risk: LUMA is a young chain with fewer nodes than XRPL.', 'Regulatory risk: rules for digital assets and charitable solicitation vary by place and may change.'] },
    ] },
    { kicker: '14', title: 'Direction', toc: true, blocks: [
      { t: 'p', x: 'The following are areas the team intends to explore. They are directions, not promises, and have no dates.' },
      { t: 'ul', x: ['Credential-weighted community governance.', 'More verifiable reporting for Deployments, including on-ledger receipts.', 'Additional pools and trading pairs on both chains.', 'More local Heroes and partner organisations.', 'Wider wallet support.'] },
    ] },
    { kicker: '15', title: 'Disclaimer', toc: true, blocks: [
      { t: 'p', x: 'This document is for information only. It is not an offer or solicitation to buy or sell any asset, and it is not investment, legal, tax or accounting advice. UnionCoin and UNION are community and giving tokens; nothing here promises any price, return or utility beyond what the software does today. Digital assets are volatile and you can lose everything you put in.' },
      { t: 'p', x: 'Descriptions of future plans are statements of intent and may change. Addresses and figures should be verified on a public ledger before use. UnionCoin is supported by BONSAI Finance & Equity.' },
    ] },
  ],
};
