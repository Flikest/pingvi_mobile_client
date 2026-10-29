export type FileStatus = {
	dilename: string 
	status: string 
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
	progress: number   // 0..100
	loaded: number
	total: number
}
