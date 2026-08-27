export type UserStatus = {
	user_id: string
	status: string 
	timestamp: string 
}

export type UserPresence = {
	user_id: string 
    active_chat: string 
	typing_chat: string 
	is_online: boolean
	last_seen: string 
}

export type TypingStatus = {
	user_id: string 
	chat_id: string 
	is_typing: boolean
	timestamp: string 
}

export type StatusRequest = {
	user_ids: string[]
}

export type StatusResponse = {
	statuses: Map<string, UserStatus>
}

export type PresenceResponse = {
	presences: Map<string, UserPresence>
}

export type ActiveChatUpdate = {
	user_id: string
	chat_id: string
}

export type TypingUpdate = {
	user_id: string
	chat_id: string 
	is_typing: boolean
}
