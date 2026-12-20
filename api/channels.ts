import { baseMessengerUrl } from "@/constants/baseurls";
import { Channel, ChannelMember, CreateChannelRequest, DeleteChannelRequest, KickChannelMemberRequest, UpdateChannelRequest } from "@/dto/channels";
import { StartСommunitiesData } from "@/dto/chats";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function createChannel(body: CreateChannelRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "channels", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
    })

    if (response.status === 401) {
            await refreshTokens()
            return await createChannel(body)
    }

    return await response.json() as Channel
}

export async function joinChannel(channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `channels/join/${channel_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens()
        return await joinChannel(channel_id)
    }

    return await response.json() as string
}

export async function kickChannelMember(body: KickChannelMemberRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `channels/kick`, {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens()
        return await kickChannelMember(body)
    }

    return await response.json() as string
}

export async function leaveFromChannel(channelId: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `channels/${channelId}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens()
        return await leaveFromChannel(channelId)
    }

    return await response.json() as string
}

export async function getChannels(user_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `all/channels/${user_id}`,{
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens()
        return await getChannels(user_id)
    }

    return await response.json() as Channel[]
}

export async function GetChannelMembers(channelId: string) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await apiFetch(baseMessengerUrl + `channels/member/all/${channelId}`, {
        method: "GET",
        headers,
    })
    
    if (response.status === 401) {
        await refreshTokens()
        return await GetChannelMembers(channelId)
    }
    
    return await response.json() as ChannelMember[]
}

export async function updateChannelMember(body: ChannelMember) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await apiFetch(baseMessengerUrl + `channels/member`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens()
        return await updateChannelMember(body)
    }

    return await response.json() as ChannelMember
}

export async function getChannelSnapshotById(channelId: string ) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await apiFetch(baseMessengerUrl + `channels/snapshot/${channelId}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens()
        return await getChannelSnapshotById(channelId)
    }


    return await response.json() as StartСommunitiesData
}

export async function getChannelById(channelId: string) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await apiFetch(baseMessengerUrl + `channels/${channelId}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens()
        return await getChannelById(channelId)
    }


    return await response.json() as Channel
}

export async function updateChannels(body: UpdateChannelRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `channels/`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens()
        return await updateChannels(body)
    }

    return await response.json() as Channel
}

export async function deleteChannel(body: DeleteChannelRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "channels", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens()
        return await deleteChannel(body)
    }

    return await response.json() as string
}

/**
 * Получает список разрешений для канала с сервера
 */
export async function getChannelPermissions(channelId: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `channels/${channelId}/permissions`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens()
        return await getChannelPermissions(channelId)
    }

    if (!response.ok) {
        console.error("[getChannelPermissions] ✖ Non-OK response:", {
            url: `${baseMessengerUrl}channels/${channelId}/permissions`,
            status: response.status,
            statusText: response.statusText,
        })
        return []
    }

    return await response.json() as { permission_type: string; user_id_or_role: string; value: boolean }[]
}
