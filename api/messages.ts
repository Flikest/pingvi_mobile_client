import { baseMessengerUrl } from "@/constants/baseurls";
import { ClearMessage } from "@/dto/messages";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function getMessages(chat_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `messages/${chat_id}`, {
        method: "GET",
        headers,
    })

    return response
}

export async function clearChat(body: ClearMessage) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `messages/clear`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function previewLink(link: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `preview/${link}`, {
        method: "GET",
        headers,
    })

    return response
}
