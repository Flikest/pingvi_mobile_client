import { baseExchangeUrl } from "@/constants/baseurls";
import { DeleteApiKeys, UserCexExchangeKeys } from "@/dto/exchangeApiKeys";
import { apiFetch } from "@/utils/seed/apiClient";
import { formirateHeader } from "@/utils/seed/formirateHeaders";
import { refreshTokens } from "./sso";


export async function addApiKeys(keys: UserCexExchangeKeys) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseExchangeUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(keys),
    });

    if (response.status === 401) {
        await refreshTokens();
        return await addApiKeys(keys);
    }

    return await response.json() as UserCexExchangeKeys;
};

export async function updateApiKeys(keys: UserCexExchangeKeys) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseExchangeUrl, {
        method: "PUT",
        headers,
        body: JSON.stringify(keys),
    });

    if (response.status === 401) {
        await refreshTokens();
        return await updateApiKeys(keys);
    }

    return await response.json() as UserCexExchangeKeys;
};

export async function deleteApiKeys(keys: DeleteApiKeys) {
    const { headers } = await formirateHeader("application/json");

    const response = await apiFetch(baseExchangeUrl, {
        method: "DELETE",
        headers,
        body: JSON.stringify(keys),
    });

    if (response.status === 401) {
        await refreshTokens();
        return await deleteApiKeys(keys);
    }

    return await response.json() as {status: string};
};
