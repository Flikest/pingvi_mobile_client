import { baseMessengerUrl } from "@/constants/baseurls"
import { formirateHeader } from "@/utils/seed/formirateHeaders"

export async function GetStartMyChats() {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `chats/me`, {
        method: "GET",
        headers,
    })

    return response
}
