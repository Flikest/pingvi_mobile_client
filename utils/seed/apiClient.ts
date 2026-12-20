import { refreshTokens } from "@/api/sso";
import { deleteToken, getToken, saveToken } from "@/tokens/tokenStorage";

export class AuthError extends Error {
    readonly status: number;
    readonly redirectTo: string;

    constructor(message: string, status: number, redirectTo: string) {
        super(message);
        this.name = "AuthError";
        this.status = status;
        this.redirectTo = redirectTo;
    }
}

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
    if (refreshPromise) {
        return refreshPromise;
    }

    const run = async (): Promise<string | null> => {
        try {
            isRefreshing = true;
            const data = (await refreshTokens()) as
                | {
                      access_token?: string;
                      refresh_token?: string;
                      refresh_tokens?: string;
                  }
                | undefined;

            const accessToken =
                data?.access_token ?? (await getToken("access_token")) ?? "";
            const refreshToken =
                data?.refresh_token ??
                data?.refresh_tokens ??
                (await getToken("refresh_token")) ??
                "";

            if (accessToken) {
                await saveToken("access_token", accessToken);
            }
            if (refreshToken) {
                await saveToken("refresh_token", refreshToken);
            }

            return accessToken || null;
        } catch (error) {
            console.error("[apiClient] ⚠️ refresh tokens failed:", error);
            try {
                await deleteToken("access_token");
                await deleteToken("refresh_token");
                await deleteToken("session_id");
            } catch {
                /* очистка не критична */
            }
            return null;
        } finally {
            isRefreshing = false;
            refreshPromise = null;
        }
    };

    refreshPromise = run();
    return refreshPromise;
}

async function clearAuth(): Promise<void> {
    try {
        await deleteToken("access_token");
        await deleteToken("refresh_token");
        await deleteToken("session_id");
    } catch {
        /* ignore */
    }
}

export async function apiFetch(
    input: RequestInfo | URL,
    init: RequestInit = {}
): Promise<Response> {
    const accessToken = await getToken("access_token");

    const headers = new Headers(init.headers);
    if (accessToken) {
        headers.set("Authorization", accessToken);
    }

    let response: Response;
    try {
        response = await fetch(input, {
            ...init,
            headers,
        });
    } catch (error) {
        if (
            error instanceof Error &&
            (error.name === "AbortError" ||
                /abort|cancel|closed|network|failed to fetch/i.test(error.message))
        ) {
            throw error;
        }
        throw error;
    }

    if (response.status === 401) {
        const newToken = await refreshAccessToken();

        if (newToken) {
            const retryHeaders = new Headers(init.headers);
            retryHeaders.set("Authorization", newToken);
            try {
                response = await fetch(input, {
                    ...init,
                    headers: retryHeaders,
                });
            } catch (error) {
                if (
                    error instanceof Error &&
                    (error.name === "AbortError" ||
                        /abort|cancel|closed|network|failed to fetch/i.test(error.message))
                ) {
                    throw error;
                }
                throw error;
            }
            return response;
        }

        await clearAuth();
        throw new AuthError(
            "Сессия истекла. Пожалуйста, войдите в аккаунт снова.",
            401,
            "/login"
        );
    }

    return response;
}
