import { baseSFUUrl } from "@/constants/baseurls";
import { CreateJoinToken } from "@/dto/sfu";
import { formirateHeader } from "@/utils/seed/formirateHeaders";

export async function createJoinToken(body: CreateJoinToken) {
    const { headers } = await formirateHeader("application/json");

    const response = await fetch(baseSFUUrl + "/create_join_token", {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    return response;
};
