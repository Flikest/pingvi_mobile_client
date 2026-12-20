export type CreateWallet = {
	eth: {
		address: string
	}
	sol: {
		address: string
	}
	btc: {
		address: string
	}
}

export type SelectKeys = {
	eth: string
	sol: string
	btc: string
}

export type BlockbookTx = {
	txid: string
	block_time: number
	block_height: number
}

export type BlockbookResponse = {
	page: number          
	total_pages: number         
	address: string       
	balance: string       
	total_received: string      
	total_sent: string      
	txs: number    
	transactions: BlockbookTx[]
}

export type Operation = {
	type: string
	asset: string
	value: string
	remainder: string
	tx_hash: string
	timestamp: string 
}

export type UserCexExchangeKeys = {
	user_id:  string  
	cex_name:  string  
	encrypted_api_key:   string 
	encrypted_secret_key:   string 
	encrypted_passphrase:  string  
	encrypted_dek:  string  
	at: string
}

export type SendTransaction = {
	net: string
	type: string
	tx_hex: string
	exchange_name: string
	ccy: string
	chain: string
	to_address: string
	amount: string
	dest: string
}

export type ConvertCurrency = {
	min: string
	max: string
	ccy: string
	icon: string
}

export type GetConvertQuote = {
	exchange_name: string
	from_coin: string
	to_coin: string
	amount: string 
}

export type ConfirmConvertQuote = {
	exchange_name: string 
	quote_tx_id: string 
}

export type DeleteApiKeys = {
	exchange_name: string
}
