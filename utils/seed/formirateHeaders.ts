import { getToken } from "@/tokens/tokenStorage";

export async function formirateHeader(contentType: string) {
    const accessToken = await getToken('access_token');
    const refreshTokens = await getToken("refresh_token")
    return {
        headers: {
            'Content-Type': contentType,
            ...(accessToken ? { 'Authorization': `${accessToken}` } : {}),
            ...(refreshTokens ? { 'X-Refresh-Token': `${refreshTokens}`} : {})
        },
    }
}
