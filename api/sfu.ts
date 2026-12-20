import { baseSFUUrl } from "@/constants/baseurls";
import { CreateJoinToken } from "@/dto/sfu";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function createJoinToken(body: CreateJoinToken) {
    const url = baseSFUUrl + "rooms/create_join_token";
    console.log("[createJoinToken] called", { body, url });

    let headers: Record<string, string>;
    try {
        const res = await formirateHeader("application/json");
        headers = res.headers;
        console.log("[createJoinToken] headers ready", Object.keys(headers));
    } catch (e) {
        console.error("[createJoinToken] formirateHeader failed", e);
        throw e;
    }

    let response: Response;
    try {
        response = await apiFetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify(body),
        });
    } catch (e) {
        console.error("[createJoinToken] apiFetch failed", e);
        throw e;
    }

    console.log("[createJoinToken] response", response.status);

    if (response.status === 401) {
        console.log("[createJoinToken] 401 -> refreshTokens");
        await refreshTokens();
        return await createJoinToken(body);
    }

    if (!response.ok) {
        const text = await response.text().catch(() => "");
        console.error("[createJoinToken] bad status", response.status, text);
        throw new Error(`createJoinToken failed: ${response.status} ${text}`);
    }

    const token = await response.json() as string;
    console.log("[createJoinToken] token received", typeof token, token?.slice?.(0, 20));
    return token;
};
