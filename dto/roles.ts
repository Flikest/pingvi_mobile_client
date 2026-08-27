export type Role = {
    id: string 
	channel_id: string 
	name: string 
	color: string 
	permissions: string 
	is_mentionable: boolean
	is_default: boolean
	created_at: boolean
	updated_at: string 
}

export type ChannelMember = {
	channel_id: string 
	user_id: string 
	is_bot: string 
	is_muted: string 
	role_id: string 
	nickname: string 
	joined_at: string 
}

export type CreateRole =  {
	user_id: string 
	channel_id: string 
	name: string 
	color: string 
	permissions: string 
	is_mentionable: boolean
	is_default: boolean
}

export type UpdateRole = {
	user_id: string 
	id: string 
	channel_id: string 
	name: string 
	color: string 
	permissions: string 
	is_mentionable: boolean 
	is_default: boolean
}

export type DeleteRole = {
	user_id  : string 
	role_id   : string 
	channel_id: string 
}
