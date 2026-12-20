export interface Directory {
    id: string
    channel_id: string
    name: string
}

export interface CreateDirectoryRequest {
    channel_id: string
    name: string
}

export interface UpdateDirectoryRequest {
    id: string
    channel_id: string
    name: string
}

export interface DeleteDirectoryRequest {
    id: string
    channel_id: string
}
