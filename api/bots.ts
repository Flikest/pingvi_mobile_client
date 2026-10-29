import { baseBotsUrl } from "@/constants/baseurls";
import { Bot, BotResponse, CreateBotRequest } from "@/dto/bots";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function createBot(body:CreateBotRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + "bots/create", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    return await response.json() as Bot;
};

export async function getMyBots() {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + "bots/me", {
        method: "GET",
        headers,
    });

    return await response.json() as Bot[]
}

export async function getBotById(bot_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + `bots/${bot_id}`, {
        method: "GET",
        headers,
    });

    return await response.json() as Bot;
};

export async function updateBot(body: Bot) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + "bots/update", {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    });

    return await response.json() as Bot;
};

export async function deleteBot(bot_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + `bots/delete/${bot_id}`, {
        method: "DELETE",
        headers,
    });

    return await response.json() as BotResponse;
}
