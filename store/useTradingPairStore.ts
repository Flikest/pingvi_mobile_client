import { create } from "zustand";

interface tradingPairState {
    tradingPair: string;
    changeTradingPair: (tp: string) => void;
}

export const useTradingPairStore = create<tradingPairState>((set) => ({
    tradingPair: "",
    changeTradingPair: (s: string) => set((state) => ({tradingPair: s}))
}))
