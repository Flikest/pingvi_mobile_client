export type Topic = {
	id: string 
	channel_id: string 
	directory_id: string 
	name: string 
	topic_type: string
	room_participants: VoiceUserState[]
	position: number
	is_private: boolean
	created_at: string 
	updated_at: string
	last_message?: string;
  	sended_at?: string;
}

export type VoiceUserState = {
	UserID: string  
	Muted: boolean
	Deafened: boolean
}


export type CreateTopic = {
	user_id   : string 
	channel_id: string 
	name     : string 
	topic_type: string 
	position : string 
	is_private: boolean
}

export type UpdateTopic = {
	id        : string 
	user_id   : string 
	channel_id: string 
	name      : string 
	topic_type: string 
	position  : number
	is_private: boolean
}

export type DeleteTopic = {
	id        : string 
	user_id   : string 
	channel_id: string 
}
