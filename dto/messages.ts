import { Reaction } from "./messenger"

export type Message = {
	id: string
	channel_id?: string
	chat_id: string
	sender_id: string
	message: string
	is_my: boolean
	is_system: boolean
	reply_to_id: string
	created_at: string
	updated_at?: string
}

export type MessageCursor = {
	direction: 'older' | 'newer'
	cursor: string | null
	limit: number
}

export type MessagesPage = {
	messages: Message[]
	has_more: boolean
}

export type ServerMessage = {
	operation: string
	message: Message
	reaction: Reaction
	status: string
	statuses: Statuses[]
	channel_id?: string
}

export type Statuses = {
	user_id: string
	user_name: string
	active_chat: string
	typing_chat: string
	is_online: string
	last_seen: string
}

export type LinkPreviewResponse = {
	type: string
	message: string
}

export type ReadMessage = {
	chat_id: string
	user_id: string
	nessage_id:string
	at: string
}

export type AddMessage = {
	chat_id: string
	sender_id: string
	message: string
	is_system: boolean
}

export type LeaveMemberMessage = {
	chat_id: string
	message: string
}

export type KickMemberMessage = {
	user_id: string
	chat_id: string
	message: string
}

export type UpdateMessage = {
	id: string
	user_id: string
	chat_id: string
	sender_id: string
	message: string
	reply_to_id: string
	created_at: string
}

export type ClearMessage = {
	community_type: string
	community_id: string
	user_id: string
}

export type DeleteMessage = {
	id: string
	chat_id: string
	sender_id: string
}

export type DeleteChatMessage = {
	chat_id: string
}
