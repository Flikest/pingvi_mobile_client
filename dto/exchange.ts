export type CandleDataset = {
	time: string 
	open: number
	close: number
	high: number
	low: number
	volume: number
}

export type CandleStreamDataset = {
	time: string
	open: string
	high: string
	low: string
	close: string
	volume: string
	confirm: boolean
}

export type SearchInstrumentResponse = {
	exchange_name: string
	symbol: string
	logo_url: string
	inst_type: string
	last_close_price: CandleDataset
}

export type OrderBookEntry = {
	price: number
	quantity: number
	total: number
}

export type OrderBookData = {
	bids: OrderBookEntry[]
	asks: OrderBookEntry[]
	max_volume:  number
	max_total:  number
	spread: number
	mid_price:  number
}
