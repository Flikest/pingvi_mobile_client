import { baseMessengerUrl } from "@/constants/baseurls";
import { ClearMessage, LinkPreviewResponse, Message } from "@/dto/messages";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function getMessages(chat_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `messages/${chat_id}`, {
        method: "GET",
        headers,
    })

    return await response.json() as Message[];
}

export async function clearChat(body: ClearMessage) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `messages/clear`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as {chat_id: string};
}

export async function previewLink(link: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `preview/${link}`, {
        method: "GET",
        headers,
    })

    return await response.json() as LinkPreviewResponse;
}
