import { baseMessengerUrl } from "@/constants/baseurls";
import { CreateChannelRequest, DeleteChannelRequest, KickChannelMemberRequest, UpdateChannelRequest } from "@/dto/channels";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function createChannel(body: CreateChannelRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseMessengerUrl + "channels", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
    });

    return response;
}

export async function joinChannel(channel_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseMessengerUrl + `channels/join/${channel_id}`, {
        method: "GET",
        headers,
    })

    return response;
}

export async function kickChannelMember(body: KickChannelMemberRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `channels/kick`, {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })

    return response;
}

export async function leaveFromChannel(channelId: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseMessengerUrl + `channels/${channelId}`, {
        method: "GET",
        headers,
    });

    return response;
}

export async function getChannels(user_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `channels/${user_id}`,{
        method: "GET",
        headers,
    })

    return response
}

export async function updateChannels(body: UpdateChannelRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `channels/update`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function deleteChannel(body: DeleteChannelRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + "channels", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return response
}
