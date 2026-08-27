import { baseMessengerUrl } from "@/constants/baseurls";
import { CreateRole, DeleteRole, UpdateRole } from "@/dto/roles";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function getPermissions(channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `roles/permissions/${channel_id}`, {
        method: "GET",
        headers,
    })

    return response
}

export async function createRole(body: CreateRole) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `roles`, {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function getAllRoles (channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `roles/${channel_id}`, {
        method: "GET",
        headers,
    })

    return response
}

export async function updateRole(body: UpdateRole) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await fetch(baseMessengerUrl + `roles`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function deleteRole(body: DeleteRole) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `roles`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return response
}
