export type Directory = {
	id: string  
	channel_id: string  
	name: string
	createdAt: string
	updatedAt: string 
}

export type CreateDirectory = {
	user_id: string
	id: string
	channel_id: string 
	name: string  
}

export type UpdateDirectory = {
	userID: string 
	id: string 
	channel_id: string 
	name: string  
}

export type DeleteDirectory = {
	user_id: string
	channel_id: string 
	id: string 
}
