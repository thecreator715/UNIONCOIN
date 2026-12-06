
import React from 'react';
import { Badge, TokenInfo } from './types';
import { Shield, Heart, Zap, Award, Star, Compass } from 'lucide-react';

export const BADGES: Badge[] = [
  { id: '1', name: 'First Donor', icon: 'Heart', description: 'Made your first donation to a charity.', unlocked: false },
  { id: '2', name: 'Union Hero', icon: 'Shield', description: 'Contributed over 1000 UnionCoin to the ecosystem.', unlocked: false },
  { id: '3', name: 'Volunteer Pro', icon: 'Zap', description: 'Participated in a local community event.', unlocked: false },
  { id: '4', name: 'Master Philanthropist', icon: 'Award', description: 'Donated to 5 different charities.', unlocked: false },
  { id: '5', name: 'Early Adopter', icon: 'Star', description: 'Joined the UnionCoin ecosystem in its first year.', unlocked: true },
  { id: '6', name: 'Global Impact', icon: 'Compass', description: 'Supported an international relief effort.', unlocked: false },
];

const generateChartData = (base: number, volatility: number) => {
  return Array.from({ length: 24 }, (_, i) => ({
    time: `${i}:00`,
    value: base + (Math.random() - 0.5) * volatility
  }));
};

export const TOKENS: TokenInfo[] = [
  {
    id: 'xrp',
    name: 'XRP',
    symbol: 'XRP',
    price: 2.06,
    change24h: -0.45,
    marketCap: '$124.91B',
    volume24h: '$1.35B',
    supply: '100 billion XRP',
    description: 'Fast, Sustainable Digital Asset for Cross-Border Payments. The native digital asset on the XRP Ledger.',
    color: '#2563eb',
    history: generateChartData(2.0, 0.4)
  },
  {
    id: 'unioncoin',
    name: 'UnionCoin',
    symbol: 'UC',
    price: 0.0098,
    change24h: 2.32,
    marketCap: '$502.75M',
    volume24h: '$29.19M',
    supply: '50 billion UnionCoin',
    description: 'Empowering Charitable Giving Through Blockchain. A Non-Profit Humanitarian Coin built on the XRP Ledger.',
    color: '#9333ea',
    history: generateChartData(0.01, 0.005)
  },
  {
    id: 'usdm',
    name: 'USDM',
    symbol: 'USDM',
    price: 1.00,
    change24h: 0.01,
    marketCap: '$5.20M',
    volume24h: '$2.15M',
    supply: '5.2 million USDM',
    description: 'MagicMint Digital Dollar. A high-liquidity XRPL stablecoin designed for instant humanitarian aid distribution.',
    color: '#06b6d4',
    history: generateChartData(1.0, 0.001)
  },
  {
    id: 'rlusd',
    name: 'Ripple USD',
    symbol: 'RLUSD',
    price: 1.00,
    change24h: 0.05,
    marketCap: '$10.68M',
    volume24h: '$10.10M',
    supply: '~10M Circulating',
    description: 'Stable Value for Charitable Giving. A USD-pegged stablecoin on the XRP Ledger for stability in transactions.',
    color: '#16a34a',
    history: generateChartData(1.0, 0.02)
  }
];

export const ICON_MAP: Record<string, React.ReactNode> = {
  Heart: <Heart className="w-6 h-6" />,
  Shield: <Shield className="w-6 h-6" />,
  Zap: <Zap className="w-6 h-6" />,
  Award: <Award className="w-6 h-6" />,
  Star: <Star className="w-6 h-6" />,
  Compass: <Compass className="w-6 h-6" />,
};
