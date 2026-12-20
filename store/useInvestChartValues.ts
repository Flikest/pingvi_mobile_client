import { create } from 'zustand';

interface TradingPairState {
  tradingPair: string;
  tradingPairSvgUrls: {
    base_currency: string;
    currency_quotes: string;
  };
  timeframe: string;
  changeTradingPair: (tp: string) => void;
  changeTimeframe: (tf: string) => void;
}

export const useTradingPairStore = create<TradingPairState>((set) => ({
  tradingPair: 'btc/usdt',
  tradingPairSvgUrls: {
    base_currency: 'https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?',
    currency_quotes: 'https://www.bybit.com/bycsi-root/app/assets/token/f904fc2c215f7f86cea97f5b562217ad.svg?',
  },
  timeframe: '1w',
  changeTradingPair: (s: string) => set(() => ({ tradingPair: s })),
  changeTimeframe: (s: string) => set(() => ({ timeframe: s })),
}));
