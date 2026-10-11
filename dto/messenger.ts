export type StartСommunitiesData = {
    type: "channel" | "group" | "personal_chat" 
    communities: Channel | Group | PersonalChat
    is_bot: boolean
    is_muted: boolean
    unread_messages: number
    last_message: string
    sended_at: string
}

export type Channel = {
    id: string
    name: string
    description: string
    owner_id: string
    icon_url: string
    is_public: boolean
    created_at: string
    updated_at: string
}

export type Topic = {
    id: string
    channel_id: string
    name: string
    topic_type: 'voice' | 'text';
    position: number
    is_private: boolean
    created_at: string
    updated_at: string
}

export type Group = {
    id: string
    name: string
    avatar_links: string[]
    owner_id: string
    invitation_link: string
    is_public: boolean
    created_at: string
    updated_at: string
}

export type PersonalChat = {
    id: string
    user_id: string
    name: string
    avatar: string[]
    created_at: string
    updated_at: string
};

export type Role = {
	id: string
	ChannelID: string
	Name: string
	Color: string
	Permissions: string
	IsMentionable: boolean
	IsDefault: boolean
	CreatedAt: string
	UpdatedAt: string
}

export type Message = {
    id: string
    chat_id: string
    sender_id: string
    message: string
    is_my: boolean
    reply_to_id: string
    created_at: string
    updated_at: string
};

export type Reaction = {
    id: string
    ChatID: string
	UserID: string
	MessageID: string
	Reaction: string
	SendedAt: string
}

export type UserReadPosition = {
    user_id: string 
    chat_id: string 
    last_read_message_id: string 
    last_read_time: string 
}

export type ReactionOnMessage = {
    UserID: string
    Reaction: string
}

export type Block = {
    message: string
    type: string
}

export type User = {
    id: string
    name: string
    avatar: string[]
    email: string
    phone_number: string
    profile_status: string
    risk_profile: string
    is_private: boolean
    last_time_entered: string
    created_at: string
    updated_at: string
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

export type GroupMember = {
    group_id: string
    user_id: string
    is_bot: boolean
    is_muted: boolean
    is_admin: boolean
    joined_at: string
}
