import { baseBotsUrl } from "@/constants/baseurls";
import { BotComand, CreateBotCommandRequest } from "@/dto/bots";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function createBotCommand(body: CreateBotCommandRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseBotsUrl + "/commands/create", {
        method: "FETCH",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as BotComand
}

export async function getBotCommandsById(bot_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseBotsUrl + `commands/${bot_id}`, {
        method: "GET",
        headers,
    })

    return await response.json() as BotComand[]
}

export async function updateBotCommand(body: BotComand) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseBotsUrl + "commands/update", {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as BotComand
}

export async function deleteBotCommand(bot_id: string, command_id: string) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await apiFetch(baseBotsUrl + `commands/delete/${bot_id}/${command_id}`, {
        method: "DELETE",
        headers,
    })

    return await response.json() as string
}
