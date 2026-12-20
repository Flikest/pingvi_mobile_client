import { Directory } from "./directory"
import { Topic } from "./topics"


export type Channel = {
    id: string 
    name: string 
    description: string
    directorys: Directory[]
    topics: Topic[]
    ownerID: string
    icon_urls: string[]
    isPublic: boolean
    createdAt: string
    updatedAt: string
}

export type CreateChannelRequest = {
    name: string
    description: string
    icon_urls: string[]
    isPublic: boolean
}

export type ChannelMember = {
    channel_id: string
    user_id: string
    is_bot: boolean
    is_muted: boolean
    role_id: string | null
    nickname: string
    avatar: string
    joined_at: string
}

export type KickChannelMemberRequest = {
    kicked_member_id: string 
    channel_id: string 
}

export type DeleteChannelRequest = {
	id: string 
}

export type UpdateChannelRequest = {
	id: string
	name: string
	description : string
	owner_id: string
	icon_urls: string[]
	is_public: boolean
	created_at: string
}


