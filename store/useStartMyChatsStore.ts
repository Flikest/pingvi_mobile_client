import { StartСommunitiesData } from "@/dto/chats";
import { create } from "zustand";

type IncomingMessagePatch = {
    last_message: string;
    sended_at: string;
    incrementUnread: boolean;
};

type StartMyChatsState = {
    chats: StartСommunitiesData[];
    loading: boolean;
    error: string | null;
    activeChatId: string | null;

    setChats: (chats: StartСommunitiesData[]) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    addChat: (chat: StartСommunitiesData) => void;
    updateChat: (chatId: string, partial: Partial<StartСommunitiesData>) => void;
    removeChat: (chatId: string) => void;
    clearChats: () => void;
    setActiveChatId: (id: string | null) => void;
    applyIncomingMessage: (chatId: string, patch: IncomingMessagePatch) => void;
};

export const useStartMyChatsStore = create<StartMyChatsState>((set) => ({
    chats: [],
    loading: false,
    error: null,
    activeChatId: null,

    setChats: (chats) => set({ chats, loading: false, error: null }),
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error, loading: false }),

    addChat: (chat) =>
        set((state) => ({ chats: [...state.chats, chat] })),

    updateChat: (chatId, partial) =>
        set((state) => ({
            chats: state.chats.map((c) =>
                getChatId(c) === chatId ? { ...c, ...partial } : c
            ),
        })),

    removeChat: (chatId) =>
        set((state) => ({
            chats: state.chats.filter((c) => getChatId(c) !== chatId),
        })),

    clearChats: () => set({ chats: [], loading: false, error: null }),

    setActiveChatId: (id) => set({ activeChatId: id }),

    applyIncomingMessage: (chatId, { last_message, sended_at, incrementUnread }) =>
        set((state) => ({
            chats: state.chats.map((c) => {
                if (getChatId(c) !== chatId) return c;
                const isActive = state.activeChatId === chatId;
                return {
                    ...c,
                    last_message,
                    sended_at,
                    unread_messages:
                        incrementUnread && !isActive
                            ? (c.unread_messages || 0) + 1
                            : c.unread_messages,
                };
            }),
        })),
}));

export const getChatId = (chat: StartСommunitiesData): string => {
    if (chat.type === "personal_chat") {
        const pc = chat.communities as { id?: string; user_id?: string };
        return String(pc.id || pc.user_id);
    }
    const c = chat.communities as { id?: string };
    return String(c.id || Math.random());
};
