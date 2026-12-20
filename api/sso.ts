import { baseSSOUrl } from "@/constants/baseurls";
import { UserProfile } from "@/dto/dto";
import {
  CreateUserRequest,
  LogInRequest,
  LogInResponse,
  LogoutRequest,
  RecoverPasswordRequest,
  RefreshTokens,
  Session,
  TwoFaRequest,
  UpdatePasswordRequest,
  UpdateUserRequest,
  User,
} from "@/dto/sso";
import { saveToken } from "@/tokens/tokenStorage";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

let refreshPromise: Promise<RefreshTokens> | null = null;

export async function refreshTokens(): Promise<RefreshTokens> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const { headers } = await formirateHeader("application/json");

      const response = await fetch(baseSSOUrl + `refresh`, {
        method: "POST",
        headers,
      });

      if (!response.ok) {
        throw new Error(`Refresh failed with status ${response.status}`);
      }

      const newTokens = (await response.json()) as RefreshTokens;
      await saveToken("access_token", newTokens.access_token);
      await saveToken("refresh_token", newTokens.refresh_token);

      return newTokens; // <-- Возвращаем объект токенов!
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// Единая обёртка для авторизованных запросов с защитой от бесконечной рекурсии
async function authFetch(
  url: string,
  options: RequestInit = {},
  isRetry = false
): Promise<Response> {
  const { headers } = await formirateHeader("application/json");

  const response = await apiFetch(url, {
    ...options,
    headers: {
      ...headers,
      ...options.headers,
    },
  });

  if (response.status === 401 && !isRetry) {
    await refreshTokens();
    return authFetch(url, options, true);
  }

  return response;
}

export async function logUp(body: CreateUserRequest) {
  const response = await apiFetch(baseSSOUrl + "logup", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return (await response.json()) as User;
}

export async function logIn(body: LogInRequest) {
  const response = await apiFetch(baseSSOUrl + "login", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return (await response.json()) as LogInResponse;
}

export async function logOut(body: LogoutRequest) {
  const response = await authFetch(baseSSOUrl + "logout", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return (await response.json()) as LogInResponse;
}

export async function updateUser(body: UpdateUserRequest) {
  const response = await authFetch(baseSSOUrl, {
    method: "PUT",
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Update user failed: ${response.status} ${errorText}`);
  }

  return (await response.json()) as UserProfile;
}

export async function updatePassword(body: UpdatePasswordRequest) {
  const response = await authFetch(baseSSOUrl + "password", {
    method: "PATCH",
    body: JSON.stringify(body),
  });

  return (await response.json()) as User;
}

export async function verify2FA(body: TwoFaRequest) {
  const response = await authFetch(baseSSOUrl + "2fa", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return (await response.json()) as LogInResponse;
}

export async function enableTwoFactorAuth() {
  const response = await authFetch(baseSSOUrl + "enable_2fa", {
    method: "PATCH",
  });

  return (await response.json()) as User;
}

export async function disableTwoFactorAuth() {
  const response = await authFetch(baseSSOUrl + "disable_2fa", {
    method: "PATCH",
  });

  return (await response.json()) as User;
}

export async function sendTemporaryLink(body: { email: string }) {
  const response = await apiFetch(baseSSOUrl + "temporary_link", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return (await response.json()) as string;
}

export async function recoverPassword(body: RecoverPasswordRequest) {
  const response = await apiFetch(baseSSOUrl + "recover_password", {
    method: "PATCH",
    body: JSON.stringify(body),
  });

  return (await response.json()) as string;
}

export async function getUserById(user_id: string) {
  const response = await authFetch(baseSSOUrl + `${user_id}`, {
    method: "GET",
  });

  return (await response.json()) as User;
}

export async function getMeProfile() {
  const response = await authFetch(baseSSOUrl + `me`, {
    method: "GET",
  });

  return (await response.json()) as UserProfile;
}

export async function getUserSessions() {
  const response = await authFetch(baseSSOUrl + `sessions`, {
    method: "GET",
  });

  return (await response.json()) as Session[];
}

export async function deleteUser() {
  const response = await authFetch(baseSSOUrl, {
    method: "DELETE",
  });

  return (await response.json()) as string;
}

export async function deleteSession(sessionId: string) {
  const response = await authFetch(baseSSOUrl + `session/${sessionId}`, {
    method: "DELETE",
  });

  return (await response.json()) as string;
}
