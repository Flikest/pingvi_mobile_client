import { baseMessengerUrl } from "@/constants/baseurls";
import { Channel, ChannelMember, CreateChannelRequest, DeleteChannelRequest, KickChannelMemberRequest, UpdateChannelRequest } from "@/dto/channels";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function createChannel(body: CreateChannelRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseMessengerUrl + "channels", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
    });

    return await response.json() as Channel;
}

export async function joinChannel(channel_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseMessengerUrl + `channels/join/${channel_id}`, {
        method: "GET",
        headers,
    })

    return await response.json() as string;
}

export async function kickChannelMember(body: KickChannelMemberRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `channels/kick`, {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as string;
}

export async function leaveFromChannel(channelId: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseMessengerUrl + `channels/${channelId}`, {
        method: "GET",
        headers,
    });

    return await response.json() as string ;
}

export async function getChannels(user_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `channels/${user_id}`,{
        method: "GET",
        headers,
    })

    return await response.json() as Channel[];
}

export async function GetChannelMembers(channelId: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `member/all/${channelId}`, {
        method: "GET",
        headers,
    })

    return await response.json() as ChannelMember[];
}

export async function updateChannels(body: UpdateChannelRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `channels/update`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as Channel;
}

export async function deleteChannel(body: DeleteChannelRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "channels", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as string;
}
