export enum Operation{
  buy = "BUY",
  sell = "SELL",
  transfer = "TRANSFER",
}

export type Asset = {
  name: string
  logo: string
  price_now: number
  exchange: string
}

export type RecomendedAsset = {
    asset: Asset
    forecast: number
}

export type YourAsset = {
    name: string
    logo: string
    purchase_price: number
    price_now: number
    api_url: string
    qty: number
    profit_and_loss_statement: number
    change: number
}

export type CandleDataset = {
    time: number;
    open: number;
    close: number;
    high: number;
    low: number;
    volume: number;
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

export type UserProfile = {
  id: string
	name: string
  is_my: boolean
  avatar: string[]
	email: string
  description: string
  phone_number: string
  profile_status: string
  risk_profile: string
  two_factor_enabled: boolean,
  is_private: boolean
  created_at: string
  updated_at: string
}

export type UserSettings = {
	user_id: string
	device: string
}

export type UserSession = {
	city: string
	country: string
  time: string
  country_img_url: string
  device: string
  ip: string
}

export type Sessions = {
    active: UserSession[]
    this_device: UserSession
};

/** Актив, найденный поиском в кошельке. */
export type SearchedAsset = {
  name: string
  /** URL svg-иконки актива. */
  icon: string
  /** Profit & loss (на сервере поле называется "p&l"). */
  pnl: number
  price: number
}

export type SearchedAssetGroupType = "spot" | "futures"

/** Группа найденных активов, сгруппированная по типу. */
export type SearchedAssetGroup = {
  type: SearchedAssetGroupType
  assets: SearchedAsset[]
}
