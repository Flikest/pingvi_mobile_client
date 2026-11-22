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

export type CreateGroup = {
	name: string   
	avatar_links: string[] 
	is_public: boolean
}

export type JoinGroup = {
	invitation_link: string
}

export type KickGroupMember = {
	member_id: string 
	kickedMember_id: string 
	group_id: string 
}

export type GroupMember = {
	group_id: string 
	user_id: string 
	name: string
	avatar: string 
	is_muted: boolean
	is_admin: boolean
	joined_at: string
}

export type UpdateGroup = {
	user_id: string
	id: string
	name: string
	avatar_links: string[]
	owner_id: string 
	is_public: boolean
	created_at: string
}

export type DeleteGroup = {
	user_id: string
	id:  string
}
