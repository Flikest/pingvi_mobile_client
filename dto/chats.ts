import { Channel } from "@/dto/channels"
import { Group } from "@/dto/group"
import { PersonalChat } from "@/dto/personalChat"

export type StartСommunitiesData = {
	type: "personal_chat" | "group" | "channel"
	communities: PersonalChat | Group | Channel 
	last_message: string
	sended_at: string
	is_bot: boolean
	is_muted: boolean
	unread_messages: number

	last_message_topic_id?: string;
	last_message_is_system?: boolean;
	last_message_username?: string;
}

/**
 * Чат, найденный поиском на главной (index).
 * Похож на StartСommunitiesData, но без последних сообщений:
 * только avatar, last seen, name и опционально количество непрочитанных.
 */
export type SearchedChat = {
	type: "personal_chat" | "group" | "channel"
	/** id чата - чтобы открыть его при выборе из результатов. */
	id: string
	name: string
	/** URL аватара, null если отсутствует. */
	avatar: string | null
	/** Last seen / последняя активность. */
	last_seen: string
	/** Опционально: количество непрочитанных сообщений. */
	unread_count?: number
}
