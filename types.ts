
export type Theme = 'light' | 'dark';

export interface UserStats {
  donationsCount: number;
  totalUSD: number;
  totalXRP: number;
  totalUnionCoin: number;
  totalLOVE: number;
  unionCoinBalance: number;
  badges: string[];
  level: number;
  xp: number;
}

export interface Donation {
  id: string;
  amount: number;
  currency: 'XRP' | 'UnionCoin' | 'PayPal' | 'LOVE' | 'USDM';
  date: string;
  charity: string;
}

export interface RecurringDonation {
  id: string;
  amount: number;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  currency: 'XRP' | 'UnionCoin' | 'PayPal' | 'LOVE' | 'USDM';
  charity: string;
  startDate: string;
  nextDate: string;
  active: boolean;
  autoPay?: boolean;
  network?: 'XRPL' | 'LUMA';
  nextTs?: number;
  lastHash?: string;
  lastError?: string;
  paidCount?: number;
  totalPaid?: number;
}

export interface ManualPayment {
  id: string;
  planId?: string;
  amount: number;
  charity: string;
  payee: string; // divercityrecords@gmail.com
  status: 'unprocessed' | 'sent';
  createdAt: string;
  method: 'PayPal';
}

export type EventCategory = 'Crisis Relief' | 'Medical' | 'Education' | 'Community' | 'Environment' | 'Technology';

export interface CharityEvent {
  id: string;
  title: string;
  description: string;
  location: string;
  goal: number;
  raised: number;
  creator: string;
  unionCoinLink: string;
  createdAt: string;
  endDate?: string;
  category: EventCategory;
  acceptedMethods: ('XRP' | 'UnionCoin' | 'PayPal' | 'LOVE' | 'USDM')[];
  tags: string[];
  status: 'active' | 'completed' | 'urgent';
}

export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  unlocked: boolean;
}

export interface TokenInfo {
  id: string;
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  marketCap: string;
  volume24h: string;
  supply: string;
  description: string;
  color: string;
  history: { time: string; value: number }[];
}

export interface AppState {
  userName: string;
  stats: UserStats;
  donations: Donation[];
  recurringPlans: RecurringDonation[];
  unprocessedPayments: ManualPayment[];
  events: CharityEvent[];
  theme: Theme;
  currentPage: 'dashboard' | 'charity' | 'volunteer' | 'tokens' | 'badges' | 'recurring' | 'events' | 'event-profile' | 'about' | 'help-me' | 'trade' | 'wallet' | 'portfolio' | 'docs' | 'goals' | 'fundme' | 'network' | 'luma-network';
  selectedEventId?: string;
}
