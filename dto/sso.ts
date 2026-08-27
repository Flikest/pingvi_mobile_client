export type CreateUserRequest = {
	name: string
	phone_number: string
	email: string
	password: string
}

export type UpdateUserRequest = {
	id: string 
	name: string 
	avatar: string 
	email: string 
	phone_number: string 
	profile_status: number 
	description: string 
	risk_profile: string 
	is_private: boolean
}

export type UpdatePasswordRequest = {
	user_id: string
	old_password: string
	new_password: string
}

export type LogInRequest = {
	email: string
	password: string
	device: string
	lat: string
	long: string
}

export type LogInResponse = {
	accessToken: string 
	refreshToken: string 
	sessionID: string 
	jwt_2fa_token: string 
}

export type TwoFaRequest = {
	hwt_2fa_token: string
	code: string
}

export type RefreshTokens = {
	access_token: string
	refresh_tokens: string
}

export type LogoutRequest = {
	user_id: string 
	session_id: string 
	device: string 
}

export type RecoverPasswordRequest = {
	yoken:string 
	new_password:string 
}

export type PasswordResetToken = {
	id: string
	user_id: string
	token: string
	used: boolean
	expires_at: string
}

export type User = {
	id: string
	name: string
	avatar: string[]
	email: string
	phone_number: string
	profile_status: string
	description: string
	risk_profile: number
	is_private: boolean
	is_activated: boolean
	twoFactor_enabled: boolean
	password_hash: string
	created_at: string
	updated_at: string
}

export type UserTokens = {
	id: string 
	user_id: string 
	access_token: string 
	refresh_token: string 
	created_at: string 
	access_expires_at: string 
	refresh_expires_at: string 
}

export type Session = {
	id: string 
	user_id: string 
	user_device: string 
	session_token: string 
	created_at: string 
	locale: string 
	locale_img_url: string  
}
