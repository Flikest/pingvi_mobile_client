import { baseMessengerUrl } from "@/constants/baseurls";
import { CreateGroup, DeleteGroup, KickGroupMember, UpdateGroup } from "@/dto/group";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function CreateGroup(body: CreateGroup) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + "/groups", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function joinGroup(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `groups/join/${group_id}`, {
        method: "GET",
        headers,
    })

    return response
}

export async function leaveGroup(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `groups/leave/${group_id}`, {
        method: "DELETE",
        headers,
    })

    return response
}

export async function getAllGroupMembers(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `groups/member/all/${group_id}`, {
        method: "GET",
        headers,
    })

    return response
}

export async function getMemberGroup(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `groups/member/${group_id}`, {
        method: "GET",
        headers,
    })

    return response
}

export async function kickMemberFromGroup(body: KickGroupMember) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `groups/kick`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function getGroup() {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `groups`, {
        method: "GET",
        headers,
    })

    return response
}

export async function updateGroup(body: UpdateGroup) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `groups`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function deleteGroup(body: DeleteGroup) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + "groups", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return response
}
