import { baseSSOUrl } from "@/constants/baseurls";
import { UserProfile } from "@/dto/dto";
import { CreateUserRequest, LogInRequest, LogInResponse, LogoutRequest, RecoverPasswordRequest, RefreshTokens, Session, TwoFaRequest, UpdatePasswordRequest, UpdateUserRequest, User } from "@/dto/sso";
import { saveToken } from "@/tokens/tokenStorage";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function logUp(body: CreateUserRequest) {
    const response = await apiFetch(baseSSOUrl + "logup", {
        method: "POST",
        body: JSON.stringify(body)
    });

    return await response.json() as User;
};

export async function logIn(body: LogInRequest) {
    const response = await apiFetch(baseSSOUrl + "login", {
        method: "POST",
        body: JSON.stringify(body)
    });

    return await response.json() as LogInResponse;
};

export async function logOut(body: LogoutRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl + "logout", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await logOut(body);
    }

    return await response.json() as LogInResponse;
};

export async function updateUser(body: UpdateUserRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await updateUser(body);
    }

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Update user failed: ${response.status} ${errorText}`);
    }

    return await response.json() as UserProfile;
};

export async function updatePassword(body: UpdatePasswordRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl + "password", {
        method: "PATCH",
        headers,
        body: JSON.stringify(body)
    })

    if (response.status === 401) {
        await refreshTokens();
        return await updatePassword(body);
    }

    return await response.json() as User;
};

export async function verify2FA(body: TwoFaRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl + "2fa", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await verify2FA(body);
    }

    return await response.json() as LogInResponse;
};

export async function enableTwoFactorAuth() {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl + "enable_2fa", {
        method: "PATCH",
        headers,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await enableTwoFactorAuth();
    }

    return await response.json() as User;
}

export async function disableTwoFactorAuth() {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl + "disable_2fa", {
        method: "PATCH",
        headers,
    });

    if (response.status === 401) {
        await refreshTokens();
        return await disableTwoFactorAuth();
    }

    return await response.json() as User;
}

export async function sendTemporaryLink(body: {email: string}) {
    const response = await apiFetch(baseSSOUrl + "temporary_link", {
        method: "POST",
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await sendTemporaryLink(body);
    }

    return await response.json() as string;
}

export async function recoverPassword(body: RecoverPasswordRequest) {
    const response = await apiFetch(baseSSOUrl + "recover_password", {
        method: "PATCH",
        body: JSON.stringify(body)
    });

    if (response.status === 401) {
        await refreshTokens();
        return await recoverPassword(body);
    }

    return await response.json() as string;
};

export async function getUserById(user_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl + `${user_id}`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getUserById(user_id);
    }

    return await response.json() as User;
};

export async function getMeProfile() {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl + `me`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getMeProfile();
    }

    return await response.json() as UserProfile;
};

export async function getUserSessions() {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl + `sessions`, {
        method: "GET",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await getUserSessions();
    }

    return await response.json() as Session[];
};

export async function refreshTokens() {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + `refresh`, {
        method: "POST",
        headers,
    });

    const newTokens = await response.json() as RefreshTokens;
    await saveToken("access_token", newTokens.access_token);
    await saveToken("refresh_token", newTokens.refresh_tokens);
};

export async function deleteUser() {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl, {
        method: "DELETE",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await deleteUser();
    }

    return await response.json() as string;
}

export async function deleteSession(sessionId: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseSSOUrl + `session/${sessionId}`, {
        method: "DELETE",
        headers,
    })

    if (response.status === 401) {
        await refreshTokens();
        return await deleteSession(sessionId);
    }

    return await response.json() as string;
}
