import { baseSFUUrl } from "@/constants/baseurls";
import { CreateJoinToken } from "@/dto/sfu";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function createJoinToken(body: CreateJoinToken) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSFUUrl + "create_join_token", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await createJoinToken(body);
    }

    return await response.json() as string;
};
