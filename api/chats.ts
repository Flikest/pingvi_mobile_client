import { baseMessengerUrl } from "@/constants/baseurls";
import { StartСommunitiesData } from "@/dto/chats";
import { getChatId } from "@/store/useStartMyChatsStore";
import { getToken } from "@/tokens/tokenStorage";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { refreshTokens } from "./sso";

const CACHE_KEY = "pingvi_start_communities_snapshot";

async function safeJson<T>(text: string): Promise<T> {
  return JSON.parse(text) as T;
}

export async function getCachedStartСommunitiesSnapshot(): Promise<StartСommunitiesData[] | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return safeJson<StartСommunitiesData[]>(raw);
  } catch {
    return null;
  }
}

export async function setCachedStartСommunitiesSnapshot(
  data: StartСommunitiesData[]
): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // не критично
  }
}

export async function removeCachedStartСommunities(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch {
    // не критично
  }
}

export function isLocalSnapshotFresh(
  local: StartСommunitiesData[] | null,
  server: StartСommunitiesData[]
): boolean {
  if (!local) return false;
  if (local.length !== server.length) return false;
  const localMap = new Map<string, StartСommunitiesData>();
  for (const chat of local) {
    const id = getChatId(chat);
    if (id) localMap.set(id, chat);
  }
  const serverMap = new Map<string, StartСommunitiesData>();
  for (const chat of server) {
    const id = getChatId(chat);
    if (id) serverMap.set(id, chat);
  }
  if (localMap.size !== serverMap.size) return false;
  for (const [id, chat] of localMap) {
    const serverChat = serverMap.get(id);
    if (!serverChat) return false;
    if (chat.type !== serverChat.type) return false;
    if (chat.communities !== serverChat.communities) return false;
    if (chat.last_message !== serverChat.last_message) return false;
    if (chat.sended_at !== serverChat.sended_at) return false;
    if (chat.is_bot !== serverChat.is_bot) return false;
    if (chat.is_muted !== serverChat.is_muted) return false;
    if (chat.unread_messages !== serverChat.unread_messages) return false;
  }
  return true;
}

export async function GetStartMyChats(isRetry = false): Promise<StartСommunitiesData[]> {
  try {
    const local = await getCachedStartСommunitiesSnapshot();
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(`${baseMessengerUrl}chats/me`, {
      method: "GET",
      headers,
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
        url: `${baseMessengerUrl}chats/me`,
        status: response.status,
        statusText: response.statusText,
        body: errorBody,
      });

      // Если 401 — пробуем обновить токен ровно один раз
      if (response.status === 401 && !isRetry) {
        const refreshToken = await getToken("refresh_token"); // Добавлен await
        if (refreshToken) {
          try {
            await refreshTokens();
            return await GetStartMyChats(true);
          } catch {
            // Если рефреш не удался — проваливаемся ниже в редирект на /login
          }
        }
      }

      // Редиректим на /login только при 401/403 (а не при 400!)
      if (response.status === 401 || response.status === 403) {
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

    if (local && isLocalSnapshotFresh(local, data)) {
      console.log("[GetStartMyChats] ✔ Local cache is fresh, using cached data.");
      return data;
    }

    console.log("[GetStartMyChats] ↻ Cache is stale, refreshing.");
    setCachedStartСommunitiesSnapshot(data);
    return data;
  } catch (error) {
    if (error instanceof Error) {
      console.error("[GetStartMyChats] ✖ Error:", {
        name: error.name,
        message: error.message,
        status: (error as any).status,
        redirectTo: (error as any).redirectTo,
      });
    } else {
      console.error("[GetStartMyChats] ✖ Unknown error:", error);
    }
    throw error;
  }
}

export async function SearchCommunities(
  query: string,
  signal?: AbortSignal,
  isRetry = false
): Promise<StartСommunitiesData[]> {
  try {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return [];
    }

    const { headers } = await formirateHeader("application/json");
    const params = new URLSearchParams({ q: trimmed });
    const url = `${baseMessengerUrl}chats/search?${params.toString()}`;

    const response = await apiFetch(url, {
      method: "GET",
      headers,
      signal,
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

      console.error("[SearchCommunities] ✖ Non-OK response:", {
        url,
        status: response.status,
        statusText: response.statusText,
        body: errorBody,
      });

      // Если 401 — пробуем обновить токен ровно один раз
      if (response.status === 401 && !isRetry) {
        const refreshToken = await getToken("refresh_token");
        if (refreshToken) {
          try {
            await refreshTokens();
            return await SearchCommunities(query, signal, true);
          } catch {
            // Если рефреш не удался — проваливаемся ниже в редирект на /login
          }
        }
      }

      // Редиректим на /login только при 401/403
      if (response.status === 401 || response.status === 403) {
        const authError = new Error(
          `GET v1/chats/search failed with status ${response.status} ${response.statusText}`
        ) as Error & { status?: number; redirectTo?: string };

        authError.status = response.status;
        authError.redirectTo = "/login";
        throw authError;
      }

      const err = new Error(
        `GET v1/chats/search failed with status ${response.status} ${response.statusText}`
      ) as Error & { status?: number };

      err.status = response.status;
      throw err;
    }

    const data = (await response.json()) as StartСommunitiesData[];
    return data ?? [];
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === "AbortError") {
        return [];
      }

      console.error("[SearchCommunities] ✖ Error:", {
        name: error.name,
        message: error.message,
        status: (error as any).status,
        redirectTo: (error as any).redirectTo,
      });
    } else {
      console.error("[SearchCommunities] ✖ Unknown error:", error);
    }
    throw error;
  }
}
