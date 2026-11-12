import { baseMessengerUrl } from "@/constants/baseurls";
import { StartСommunitiesData } from "@/dto/chats";
import { getToken } from "@/tokens/tokenStorage";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";

export async function GetStartMyChats() {
    try {
        const { headers } = await formirateHeader("application/json");

        const url = baseMessengerUrl + `chats/me`;
        console.log("[GetStartMyChats] → Request:", {
            url,
            method: "GET",
            headers,
        });

        const response = await apiFetch(url, {
            method: "GET",
            headers,
        });

        console.log("[GetStartMyChats] ← Response:", {
            url,
            status: response.status,
            statusText: response.statusText,
            ok: response.ok,
            headers: Object.fromEntries(response.headers.entries()),
        });

        if (!response.ok) {
            let errorBody: unknown = null;
            try {
                errorBody = await response.json();
            } catch {
                try {
                    errorBody = await response.text();
                } catch {
                    errorBody = "<failed to read response body>";
                }
            }

            console.error("[GetStartMyChats] ✖ Non-OK response:", {
                url,
                status: response.status,
                statusText: response.statusText,
                body: errorBody,
            });

            if (response.status === 403) {
                const authError = new Error(
                    `GET v1/chats/me failed with status ${response.status} ${response.statusText}`
                ) as Error & { status?: number; redirectTo?: string };

                authError.status = response.status;
                authError.redirectTo = "/login";

                throw authError;
            }

            if (response.status === 401 && getToken("refresh_token") !== undefined) {
                await refreshTokens();
                return await GetStartMyChats();
            }

            // 400 (и 401) — повод отправить пользователя на логин
            if (response.status === 400) {
                const authError = new Error(
                    `GET v1/chats/me failed with status ${response.status} ${response.statusText}`
                ) as Error & { status?: number; redirectTo?: string };

                authError.status = response.status;
                authError.redirectTo = "/login";

                throw authError;
            }

            const err = new Error(
                `GET v1/chats/me failed with status ${response.status} ${response.statusText}`
            ) as Error & { status?: number };

            err.status = response.status;
            throw err;
        }

        const data = (await response.json()) as StartСommunitiesData[];

        console.log("[GetStartMyChats] ✔ Parsed data:", {
            count: Array.isArray(data) ? data.length : "not an array",
            data,
        });

        return data;
    } catch (error) {
        if (error instanceof Error) {
            console.error("[GetStartMyChats] ✖ Error:", {
                name: error.name,
                message: error.message,
                stack: error.stack,
                status: (error as any).status,
                redirectTo: (error as any).redirectTo,
                cause: (error as any).cause,
            });
        } else {
            console.error("[GetStartMyChats] ✖ Unknown error:", error);
        }
        throw error;
    }
}


