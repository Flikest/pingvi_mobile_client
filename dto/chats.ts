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
}
