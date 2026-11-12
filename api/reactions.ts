import { baseMessengerUrl } from "@/constants/baseurls";
import { Reaction } from "@/dto/messenger";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function getAllReactionsFromChat(chat_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseMessengerUrl + `${chat_id}`, {
        method: "GET",
        headers,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await getAllReactionsFromChat(chat_id);
    }

    return await response.json() as Reaction[];
}
