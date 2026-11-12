import { baseMessengerUrl } from "@/constants/baseurls";
import { CreateRole, DeleteRole, UpdateRole } from "@/dto/roles";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { Role } from "react-native";
import { refreshTokens } from "./sso";

export async function getPermissions(channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `roles/permissions/${channel_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getPermissions(channel_id);
    }

    return await response.json() as string;
}

export async function createRole(body: CreateRole) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `roles`, {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens();
        return await createRole(body);
    }

    return await response.json() as Role;
}

export async function getAllRoles (channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `roles/${channel_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getAllRoles(channel_id);
    }

    return await response.json() as Role[];
}

export async function updateRole(body: UpdateRole) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await apiFetch(baseMessengerUrl + `roles`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens();
        return await updateRole(body);
    }

    return await response.json() as Role;
}

export async function deleteRole(body: DeleteRole) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `roles`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens();
        return await deleteRole(body);
    }

    return await response.json() as string;
}
