import { baseMessengerUrl } from "@/constants/baseurls";
import { ClearMessage, LinkPreviewResponse, Message } from "@/dto/messages";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function getMessages(chat_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `ws/messages/${chat_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getMessages(chat_id);
    }

    return await response.json() as Message[];
}

export async function clearChat(body: ClearMessage) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `messages/clear`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens();
        return await clearChat(body);
    }

    return await response.json() as {chat_id: string};
}

export async function previewLink(link: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `preview/${link}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await previewLink(link);
    }

    return await response.json() as LinkPreviewResponse;
}
