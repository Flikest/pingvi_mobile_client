// Application layer: хук для торговой пары
// Оборачивает Zustand-стор и добавляет бизнес-логику

import { useTradingPairStore } from "@/src/infrastructure/store/tradingPair.store";
import { TradingRepository } from "@/src/data/repositories/trading.repository";
import { CandleDataset } from "@/src/domain/trading/entities";
import { useEffect, useState } from "react";

export function useTradingPair() {
  const { tradingPair, traidingPairSvgUrls, changeTradingPair } = useTradingPairStore();
  const [candles1s, setCandles1s] = useState<CandleDataset[]>([]);
  const [candles1m, setCandles1m] = useState<CandleDataset[]>([]);
  const [candles1h, setCandles1h] = useState<CandleDataset[]>([]);

  useEffect(() => {
    Promise.all([
      TradingRepository.getCandles(tradingPair, 1, 100),
      TradingRepository.getCandles(tradingPair, 60, 100),
      TradingRepository.getCandles(tradingPair, 3600, 100),
    ]).then(([s, m, h]) => {
      setCandles1s(s);
      setCandles1m(m);
      setCandles1h(h);
    });
  }, [tradingPair]);

  return { tradingPair, traidingPairSvgUrls, changeTradingPair, candles1s, candles1m, candles1h };
}
