export type UserCexExchangeKeys = {
	cex_name: string
	encrypted_api_key: string
	encrypted_secret_key: string
	enrcypted_passphrase: string | undefined
	encrypted_dek: string
	at: string
}

export type DeleteApiKeys = {
	exchange_name: string
}
