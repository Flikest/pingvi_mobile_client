import { baseMessengerUrl } from "@/constants/baseurls";
import { CreatePersonalChat, DeletePersonalChat, PersonalChat } from "@/dto/personalChat";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function createPersonalChat(body: CreatePersonalChat) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseMessengerUrl + "personal_chat", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await createPersonalChat(body);
    }

    return await response.json() as PersonalChat;
}

export async function deletePersonalChat(body: DeletePersonalChat) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseMessengerUrl + "personal_chat", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await deletePersonalChat(body);
    }

    return await response.json() as string;
}
