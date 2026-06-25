// Infrastructure: Zustand стор для торговой пары
// Перенесён из store/useTradingPairStore.ts

import { create } from "zustand";

interface TradingPairState {
  tradingPair: string;
  traidingPairSvgUrls: { base_currency: string; currency_quotes: string };
  changeTradingPair: (tp: string) => void;
}

export const useTradingPairStore = create<TradingPairState>((set) => ({
  tradingPair: "btc/usdt",
  traidingPairSvgUrls: {
    base_currency:
      "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?",
    currency_quotes:
      "https://www.bybit.com/bycsi-root/app/assets/token/f904fc2c215f7f86cea97f5b562217ad.svg?",
  },
  changeTradingPair: (s) => set({ tradingPair: s }),
}));
