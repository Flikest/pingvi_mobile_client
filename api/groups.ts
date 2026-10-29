import { baseMessengerUrl } from "@/constants/baseurls";
import { CreateGroup, DeleteGroup, Group, GroupMember, KickGroupMember, UpdateGroup } from "@/dto/group";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function createGroup(body: CreateGroup) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "groups", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as Group;
}

export async function joinGroup(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/join/${group_id}`, {
        method: "GET",
        headers,
    })

    return await response.json() as string;
}

export async function leaveGroup(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/leave/${group_id}`, {
        method: "DELETE",
        headers,
    })

    return await response.json() as string;
}

export async function getAllGroupMembers(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/member/all/${group_id}`, {
        method: "GET",
        headers,
    })

    return await response.json() as GroupMember[];
}

export async function getMemberGroup(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/member/${group_id}`, {
        method: "GET",
        headers,
    })

    return await response.json() as GroupMember;
}

export async function kickMemberFromGroup(body: KickGroupMember) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/kick`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as string;
}

export async function getGroup() {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups`, {
        method: "GET",
        headers,
    })

    return await response.json() as Group[]
}

export async function updateGroup(body: UpdateGroup) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as Group;
}

export async function deleteGroup(body: DeleteGroup) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "groups", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as string;
}
