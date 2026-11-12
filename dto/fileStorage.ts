export type FileStatus = {
	filename: string 
	status: string 
	url: string
	bucket: string 
	error: string 
}

export type IssueTemporaryURLRequest = {
	links: string[]
}

export type IssueTemporaryURLResponse = {
	temporaryURL: string
	error: string 
}

export type DeleteRequest = {
	Paths: string[]
}

export type FileUploadProgress = {
	index: number
	fileName: string
	progress: number
	loaded: number
	total: number
}
