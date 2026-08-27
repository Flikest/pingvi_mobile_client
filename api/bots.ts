import { baseBotsUrl } from "@/constants/baseurls";
import { Bot, CreateBotRequest } from "@/dto/bots";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function createBot(body:CreateBotRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseBotsUrl + "/bots/create", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    return response;
};

export async function getMyBots() {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseBotsUrl + "/bots/me", {
        method: "GET",
        headers,
    });

    return response
}

export async function getBotById(bot_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseBotsUrl + `/bots/${bot_id}`, {
        method: "GET",
        headers,
    });

    return response;
};

export async function updateBot(body: Bot) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseBotsUrl + "/bots/update", {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    });

    return response;
};

export async function deleteBot(bot_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseBotsUrl + `/bots/delete/${bot_id}`, {
        method: "DELETE",
        headers,
    });

    return response;
}
