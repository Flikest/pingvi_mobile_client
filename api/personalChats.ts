import { baseMessengerUrl } from "@/constants/baseurls";
import { DeletePersonalChat, PersonalChat } from "@/dto/personalChat";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function createPersonalChat(body: PersonalChat) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseMessengerUrl + "/personal_chat", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    return response;
}

export async function deletePersonalChat(body: DeletePersonalChat) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseMessengerUrl + "/personal_chat", {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    });

    return response;
}
