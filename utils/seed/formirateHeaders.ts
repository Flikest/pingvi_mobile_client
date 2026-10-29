import { getToken } from "@/tokens/tokenStorage";

export async function formirateHeader(contentType: string) {
    const accessToken = await getToken('access_token');

    return {
        headers: {
            'Content-Type': contentType,
            ...(accessToken ? { 'Authorization': `${accessToken}` } : {}),
        },
    }
}
