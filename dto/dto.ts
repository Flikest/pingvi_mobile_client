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
  volume: number;
  total: number; // накопленная сумма
};

export type OrderBookData = {
  bids: OrderBookEntry[]; // покупка (обычно зеленый/слева)
  asks: OrderBookEntry[]; // продажа (обычно красный/справа)
  maxVolume: number; // максимальный объем для масштабирования
  maxTotal: number; // максимальная накопленная сумма
  spread: number; // разница между лучшей ценой покупки и продажи
  midPrice: number; // средняя цена
};

