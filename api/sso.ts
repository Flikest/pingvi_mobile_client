import { baseSSOUrl } from "@/constants/baseurls";
import { CreateUserRequest, LogInRequest, LogoutRequest, RecoverPasswordRequest, TwoFaRequest, UpdatePasswordRequest, UpdateUserRequest } from "@/dto/sso";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function logUp(body: CreateUserRequest) {
    const response = await fetch(baseSSOUrl + "/logup", {
        method: "POST",
        body: JSON.stringify(body)
    });

    return response;
};

export async function logIn(body: LogInRequest) {
    const response = await fetch(baseSSOUrl + "/login", {
        method: "POST",
        body: JSON.stringify(body)
    });

    return response;
};

export async function logOut(body: LogoutRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + "/logout", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    return response;
};

export async function updateUser(body: UpdateUserRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl,{
        method: "PUT",
        headers,
        body: JSON.stringify(body)
    });

    return response;
};

export async function updatePassword(body: UpdatePasswordRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + "password", {
        method: "PATCH",
        headers,
        body: JSON.stringify(body)
    })

    return response;
};

export async function verify2FA(body: TwoFaRequest) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + "/2fa", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    return response;
};

export async function enableTwoFactorAuth() {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + "/enable_2fa", {
        method: "PATCH",
        headers,
    });

    return response;
}

export async function disableTwoFactorAuth() {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + "/disable_2fa", {
        method: "PATCH",
        headers,
    });

    return response;
}

export async function sendTemporaryLink(body: {email: string}) {
    const response = await fetch(baseSSOUrl + "/temporary_link", {
        method: "POST",
        body: JSON.stringify(body)
    });

    return response;
}

export async function recoverPassword(body: RecoverPasswordRequest) {
    const response = await fetch(baseSSOUrl + "/recover_password", {
        method: "PATCH",
        body: JSON.stringify(body)
    });

    return response;
};

export async function getUserById(user_id: string) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + `/${user_id}`, {
        method: "GET",
        headers,
    })

    return response;
};

export async function getMeProfile() {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + `/me`, {
        method: "GET",
        headers,
    })

    return response;
};

export async function getUserSessions() {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + `/sessions`, {
        method: "GET",
        headers,
    })

    return response;
};

export async function refreshTokens() {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl + `/refresh`, {
        method: "POST",
        headers,
    })

    return response;
};

export async function deleteUser() {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSSOUrl, {
        method: "DELETE",
        headers,
    })

    return response;
}

