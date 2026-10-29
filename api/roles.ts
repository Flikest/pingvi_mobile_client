import { baseMessengerUrl } from "@/constants/baseurls";
import { CreateRole, DeleteRole, UpdateRole } from "@/dto/roles";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";
import { Role } from "react-native";

export async function getPermissions(channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `roles/permissions/${channel_id}`, {
        method: "GET",
        headers,
    })

    return await response.json() as string;
}

export async function createRole(body: CreateRole) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `roles`, {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as Role;
}

export async function getAllRoles (channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `roles/${channel_id}`, {
        method: "GET",
        headers,
    })

    return await response.json() as Role[];
}

export async function updateRole(body: UpdateRole) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await apiFetch(baseMessengerUrl + `roles`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as Role;
}

export async function deleteRole(body: DeleteRole) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `roles`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as string;
}
