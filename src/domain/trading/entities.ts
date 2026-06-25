// Домен: торговля / финансы
// Чистые бизнес-типы — без зависимостей от React или библиотек

export enum Operation {
  buy = "BUY",
  sell = "SELL",
  transfer = "TRANSFER",
}

export type Asset = {
  name: string;
  logo: string;
  price_now: number;
  exchange: string;
};

export type RecomendedAsset = {
  asset: Asset;
  forecast: number;
};

export type YourAsset = {
  name: string;
  logo: string;
  purchase_price: number;
  price_now: number;
  api_url: string;
  qty: number;
  profit_and_loss_statement: number;
  change: number;
};

export type CandleDataset = {
  time: number;
  open: number;
  close: number;
  high: number;
  low: number;
};

export type OrderBookEntry = {
  price: number;
  quantity: number;
  total: number;
};

export type OrderBookData = {
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  maxVolume: number;
  maxTotal: number;
  spread: number;
  midPrice: number;
};

export type History = {
  acquired_asset: string;
  logo: string;
  price: number;
  operation: Operation;
  quantity: number;
  total: number;
  date: string;
};
