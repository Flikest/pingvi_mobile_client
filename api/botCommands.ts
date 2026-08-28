import { baseBotsUrl } from "@/constants/baseurls";
import { BotComand, CreateBotCommandRequest } from "@/dto/bots";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function createBotCommand(body: CreateBotCommandRequest) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseBotsUrl + "/commands/create", {
        method: "FETCH",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function getBotCommandsById(bot_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseBotsUrl + `/commands/${bot_id}`, {
        method: "GET",
        headers,
    })

    return response
}

export async function updateBotCommand(body: BotComand) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseBotsUrl + "commands/update", {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function deleteBotCommand(bot_id: string, command_id: string) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await fetch(baseBotsUrl + `commands/delete/${bot_id}/${command_id}`, {
        method: "DELETE",
        headers,
    })

    return response
}
