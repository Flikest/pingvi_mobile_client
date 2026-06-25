// Слой данных: репозиторий торговли
// Сейчас возвращает моки — в будущем заменить тело каждого метода на fetch/axios

import { CandleDataset, History, YourAsset } from "@/src/domain/trading/entities";
import { generateMockCandles, mockAssets, mockHistory } from "@/src/data/mock/trading.mock";

export const TradingRepository = {
  async getAssets(): Promise<YourAsset[]> {
    return mockAssets;
  },

  async getCandles(pair: string, intervalSeconds: number, count: number): Promise<CandleDataset[]> {
    // TODO: GET /candles?pair=&interval=&count=
    return generateMockCandles(intervalSeconds, count);
  },

  async getHistory(): Promise<History[]> {
    return mockHistory;
  },
};
