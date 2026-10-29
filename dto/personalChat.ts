export type PersonalChat = {
	id: string
	user_id: string
	name: string
	avatar: string
	createdAt: string
	updatedAt: string
}

/** Данные, необходимые для создания персонального чата. */
export type CreatePersonalChat = {
	user_id: string // ID собеседника
	name: string // Название чата / имя собеседника
	avatar?: string // URL аватара (опционально)
}

export type DeletePersonalChat = {
	id: string
	user_id: string
}
