// Слой данных: моковые данные торговли
// Замените на реальные API-вызовы когда будет готов бэкенд

import { CandleDataset, History, Operation, YourAsset } from "@/src/domain/trading/entities";

export const mockAssets: YourAsset[] = [
  {
    name: "Bitcoin",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
    purchase_price: 1292.8,
    price_now: 2000.8,
    api_url: "",
    qty: 2.5,
    profit_and_loss_statement: 1770,
    change: 54.8,
  },
  {
    name: "Ethereum",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/ae104848bc4dfbd1458d846211b3f9d0.svg",
    purchase_price: 734.2,
    price_now: 634.4,
    api_url: "",
    qty: 5.2,
    profit_and_loss_statement: -518.96,
    change: -13.6,
  },
  {
    name: "Solana",
    logo: "https://www.bybit.com/bycsi-root/app/assets/token/35f334c6ccb15a892e2d58794ab141ab.svg",
    purchase_price: 113.4,
    price_now: 98.0,
    api_url: "",
    qty: 12.8,
    profit_and_loss_statement: -197.12,
    change: -13.6,
  },
];

export const generateMockCandles = (intervalSeconds: number, count: number): CandleDataset[] => {
  const startTime = 1704101400;
  const data: CandleDataset[] = [];
  let price = 100;

  for (let i = 0; i < count; i++) {
    const change = (Math.random() - 0.5) * 2;
    const close = price + change;
    data.push({
      time: startTime + i * intervalSeconds,
      open: price,
      close,
      high: Math.max(price, close) + Math.random(),
      low: Math.min(price, close) - Math.random(),
    });
    price = close;
  }
  return data;
};

export const mockHistory: History[] = Array.from({ length: 20 }, (_, i) => ({
  acquired_asset: "BTC",
  logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg?quality=63&format=avif&resize=width/36",
  price: Number((Math.random() * 100 + 20).toFixed(2)),
  operation: i % 3 === 1 ? Operation.sell : Operation.buy,
  quantity: Number((Math.random() * 60 + 5).toFixed(0)),
  total: Number((Math.random() * 2000 + 500).toFixed(2)),
  date: new Date(2024, 0, i + 1, 10, 30).toISOString(),
}));
