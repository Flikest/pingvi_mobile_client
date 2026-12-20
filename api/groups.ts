import { baseMessengerUrl } from "@/constants/baseurls";
import { StartСommunitiesData } from "@/dto/chats";
import { CreateGroup, DeleteGroup, Group, GroupMember, KickGroupMember, UpdateGroup } from "@/dto/group";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function createGroup(body: CreateGroup) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "groups", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
    });

    if (response.status === 401) {
        await refreshTokens();
        return await createGroup(body);
    };

    return await response.json() as Group;
};

export async function joinGroup(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/join/${group_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await joinGroup(group_id);
    }

    return await response.json() as string;
}

export async function leaveGroup(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/leave/${group_id}`, {
        method: "DELETE",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await leaveGroup(group_id);
    }

    return await response.json() as string;
}

export async function getAllGroupMembers(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/member/all/${group_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getAllGroupMembers(group_id);
    }

    return await response.json() as GroupMember[];
}

export async function getMemberGroup(group_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/member/${group_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getMemberGroup(group_id);
    }

    return await response.json() as GroupMember;
}

export async function kickMemberFromGroup(body: KickGroupMember) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/kick`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens();
        return await kickMemberFromGroup(body);
    }

    return await response.json() as string;
}

export async function getGroupById(groupId: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups/${groupId}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getGroupById(groupId);
    }
    
    return await response.json() as Group;
}

export async function getGroupSnapshotById(groupId: string ) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await apiFetch(baseMessengerUrl + `groups/snapshot/${groupId}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens()
        return await getGroupSnapshotById(groupId)
    }


    return await response.json() as StartСommunitiesData
}

export async function getGroup() {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getGroup();
    }

    return await response.json() as Group[]
}

export async function updateGroup(body: UpdateGroup) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `groups`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens();
        return await updateGroup(body);
    }

    return await response.json() as Group;
}

export async function deleteGroup(body: DeleteGroup) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "groups", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens();
        return await deleteGroup(body);
    }

    return await response.json() as string;
}
