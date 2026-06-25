// Application layer: хук для кошелька
// Загружает активы и историю — компонент только рендерит

import { TradingRepository } from "@/src/data/repositories/trading.repository";
import { History, YourAsset } from "@/src/domain/trading/entities";
import { useEffect, useState } from "react";

export function useWallet() {
  const [assets, setAssets] = useState<YourAsset[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      TradingRepository.getAssets(),
      TradingRepository.getHistory(),
    ]).then(([a, h]) => {
      setAssets(a);
      setHistory(h);
    }).finally(() => setIsLoading(false));
  }, []);

  const totalValue = assets.reduce((sum, a) => sum + a.price_now * a.qty, 0);
  const totalPnL = assets.reduce((sum, a) => sum + a.profit_and_loss_statement, 0);

  return { assets, history, isLoading, totalValue, totalPnL };
}
