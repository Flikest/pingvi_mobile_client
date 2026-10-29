import { baseMessengerUrl } from "@/constants/baseurls";
import { CreateTopic, DeleteTopic, Topic, UpdateTopic } from "@/dto/topics";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function createTopic(body: CreateTopic) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + "topics", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as Topic; 
}

export async function getAllTopics(channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `topics/${channel_id}`, {
        method: "GET",
        headers,
    })

    return await response.json() as Topic[];
}

export async function updateTopic(body: UpdateTopic) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `topics`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as Topic;
}

export async function deleteTopic(body: DeleteTopic) {
    const { headers } = await formirateHeader("application/json")

    const response = await apiFetch(baseMessengerUrl + `topics`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return await response.json() as string;
}
