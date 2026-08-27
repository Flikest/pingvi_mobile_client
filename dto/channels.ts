export type Channel = {
    id: string 
    name: string 
    description: string
    ownerID: string
    iconURL: string
    isPublic: boolean
    createdAt: string
    updatedAt: string
}

export type CreateChannelRequest = {
    name: string
    description: string
    iconURL: string
    isPublic: boolean
}

export type ChannelMember = {
    channel_id: string
    user_id: string
    is_bot: boolean
    is_muted: boolean
    role_id: string
    nickname: string
    joined_at: string
}

export type KickChannelMemberRequest = {
    kickedMemberID: string 
    channelID: string 
}

export type DeleteChannelRequest = {
	id: string 
}

export type UpdateChannelRequest = {
	id: string
	name: string
	description : string
	owner_id: string
	icon_url: string
	is_public: boolean
	created_at: string
}


