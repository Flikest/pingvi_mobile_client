import { baseMessengerUrl } from "@/constants/baseurls";
import { CreateTopic, DeleteTopic, UpdateTopic } from "@/dto/topics";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function createTopic(body: CreateTopic) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + "topics", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    })
}

export async function getAllTopics(channel_id: string) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `/topics/${channel_id}`, {
        method: "GET",
        headers,
    })

    return response
}

export async function updateTopic(body: UpdateTopic) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `/topics`, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    })

    return response
}

export async function deleteTopic(body: DeleteTopic) {
    const { headers } = await formirateHeader("application/json")

    const response = await fetch(baseMessengerUrl + `topics`, {
        method: "DELETE",
        headers,
        body: JSON.stringify(body)
    })

    return response
}
