import { baseBotsUrl } from "@/constants/baseurls";
import { Bot, BotResponse, CreateBotRequest } from "@/dto/bots";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function createBot(body:CreateBotRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + "bots/create", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await createBot(body)
    }

    return await response.json() as Bot;
};

export async function getMyBots() {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + "bots/me", {
        method: "GET",
        headers,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await getMyBots();
    }

    return await response.json() as Bot[]
}

export async function getBotById(bot_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + `bots/${bot_id}`, {
        method: "GET",
        headers,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await getBotById(bot_id);
    }

    return await response.json() as Bot;
};

export async function updateBot(body: Bot) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + "bots/update", {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await updateBot(body)
    }

    return await response.json() as Bot;
};

export async function deleteBot(bot_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseBotsUrl + `bots/delete/${bot_id}`, {
        method: "DELETE",
        headers,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await deleteBot(bot_id);
    }

    return await response.json() as BotResponse;
}
