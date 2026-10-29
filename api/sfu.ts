import { baseSFUUrl } from "@/constants/baseurls";
import { CreateJoinToken } from "@/dto/sfu";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { apiFetch } from "@/utils/seed/apiClient";

export async function createJoinToken(body: CreateJoinToken) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSFUUrl + "create_join_token", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    return await response.json() as string;
};
