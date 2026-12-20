import { baseMessengerUrl } from "@/constants/baseurls";
import { CreateDirectoryRequest, DeleteDirectoryRequest, Directory, UpdateDirectoryRequest } from "@/dto/directories";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function createDirectory(body: CreateDirectoryRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "directorys", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
    })

    if (response.status === 401) {
        await refreshTokens()
        return await createDirectory(body)
    }

    return await response.json() as Directory
}

export async function getAllDirectories(channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `directorys/${channel_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens()
        return await getAllDirectories(channel_id)
    }

    return await response.json() as Directory[]
}

export async function updateDirectory(body: UpdateDirectoryRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "directorys", {
        method: "PUT",
        headers,
        body: JSON.stringify(body),
    })

    if (response.status === 401) {
        await refreshTokens()
        return await updateDirectory(body)
    }

    return await response.json() as Directory
}

export async function deleteDirectory(body: DeleteDirectoryRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "directorys", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body),
    })

    if (response.status === 401) {
        await refreshTokens()
        return await deleteDirectory(body)
    }

    return await response.json() as string
}
