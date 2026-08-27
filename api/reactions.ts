import { baseMessengerUrl } from "@/constants/baseurls";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function getAllReactionsFromChat(chat_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseMessengerUrl + `/${chat_id}`, {
        method: "GET",
        headers,
    });

    return response;
}
