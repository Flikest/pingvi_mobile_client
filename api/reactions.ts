import { baseMessengerUrl } from "@/constants/baseurls";
import { Reaction } from "@/dto/messenger";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function getAllReactionsFromChat(chat_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseMessengerUrl + `${chat_id}`, {
        method: "GET",
        headers,
    });

    return await response.json() as Reaction[];
}
