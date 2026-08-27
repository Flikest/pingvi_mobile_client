export type Bot = {
	id: string
	name: string 
	description: string 
	avatar: string 
	creator_id: string 
	token: string 
	created_at: string 
}

export type BotComand = {
	id: string
	bot_id: string
	command: string
	description: string
}

export type CreateBotRequest = {
	name: string
	description: string
	avatar: string
}

export type CreateBotCommandRequest = {
	bot_id: string
	command: string
	description: string
}

export type BotResponse = {
	bot: Bot
	commands: BotComand[]
}
