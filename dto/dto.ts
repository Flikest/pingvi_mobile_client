export enum Operation{
  buy = "BUY",
  sell = "SELL",
  transfer = "TRANSFER",
}

export type Asset = {
    name: string
    logo: string
    purchase_price: number
    api_url: string
}

export type CandleDataset = {
    time: string;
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
  acquired_asset: string
  logo: string
  price: number
  operation: Operation
  quantity: number
  total: number
  date: string
}
