import { baseBotsUrl } from "@/constants/baseurls";
import { BotComand, CreateBotCommandRequest } from "@/dto/bots";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function createBotCommand(body: CreateBotCommandRequest): Promise<BotComand> {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + "/commands/create", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await createBotCommand(body);
    }
    return await response.json() as BotComand;
}

export async function getBotCommandsById(bot_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseBotsUrl + `commands/${bot_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getBotCommandsById(bot_id);
    }

    return await response.json() as BotComand[]
}

export async function updateBotCommand(body: BotComand) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseBotsUrl + "commands/update", {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens();
        return await updateBotCommand(body);
    }

    return await response.json() as BotComand
}

export async function deleteBotCommand(bot_id: string, command_id: string) {
    const { headers } = await formirateHeader("application/json")
    
    const response = await apiFetch(baseBotsUrl + `commands/delete/${bot_id}/${command_id}`, {
        method: "DELETE",
        headers,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await deleteBotCommand(bot_id, command_id);
    }

    return await response.json() as string;
}
