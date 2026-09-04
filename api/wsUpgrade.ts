import { getToken } from "@/tokens/tokenStorage"

export function wsConnect() {
    const session_id = getToken("session_id")

    const socket = new WebSocket(`ws://localhost:8082/ws/${session_id}`)

    return socket
}


