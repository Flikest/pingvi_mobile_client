import { StartСommunitiesData } from "@/dto/chats";
import { create } from "zustand";

type StartMyChatsState = {
    chats: StartСommunitiesData[];
    loading: boolean;
    error: string | null;

    setChats: (chats: StartСommunitiesData[]) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    addChat: (chat: StartСommunitiesData) => void;
    updateChat: (chatId: string, partial: Partial<StartСommunitiesData>) => void;
    removeChat: (chatId: string) => void;
    clearChats: () => void;
};

export const useStartMyChatsStore = create<StartMyChatsState>((set) => ({
    chats: [],
    loading: false,
    error: null,

    setChats: (chats) => set({ chats, loading: false, error: null }),

    setLoading: (loading) => set({ loading }),

    setError: (error) => set({ error, loading: false }),

    addChat: (chat) =>
        set((state) => ({
            chats: [...state.chats, chat],
        })),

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
}));

export const getChatId = (chat: StartСommunitiesData): string => {
    if (chat.type === "personal_chat") {
        const pc = chat.communities as { id?: string; user_id?: string };
        return String(pc.id || pc.user_id);
    }
    const c = chat.communities as { id?: string };
    return String(c.id || Math.random());
};
