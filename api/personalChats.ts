import { baseMessengerUrl } from "@/constants/baseurls";
import { CreatePersonalChat, DeletePersonalChat, PersonalChat } from "@/dto/personalChat";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function createPersonalChat(body: CreatePersonalChat) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseMessengerUrl + "personal_chat", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    return await response.json() as PersonalChat;
}

export async function deletePersonalChat(body: DeletePersonalChat) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseMessengerUrl + "personal_chat", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    });

    return await response.json() as string;
}
