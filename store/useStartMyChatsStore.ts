import { StartСommunitiesData } from "@/dto/chats";
import { create } from "zustand";

type IncomingMessagePatch = {
    last_message: string;
    sended_at: string;
    incrementUnread: boolean;
    channelId?: string | null; // Опциональный ID канала с сервера
    topicId?: string; // ID топика (для каналов)
    isSystem?: boolean; // Является ли сообщение системным
    senderId?: string; // ID отправителя сообщения
    isMy?: boolean; // Является ли сообщение моим
};

type StartMyChatsState = {
    chats: StartСommunitiesData[];
    loading: boolean;
    error: string | null;
    activeChatId: string | null; // Хранит ID активного чата (группы, ЛС или конкретного топика)

    setChats: (chats: StartСommunitiesData[]) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    addChat: (chat: StartСommunitiesData) => void;
    updateChat: (id: string, partial: Partial<StartСommunitiesData>) => void;
    removeChat: (id: string) => void;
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

    updateChat: (id, partial) =>
        set((state) => ({
            chats: state.chats.map((c) =>
                isSameEntity(c, id) ? { ...c, ...partial } : c
            ),
        })),

    removeChat: (id) =>
        set((state) => ({
            chats: state.chats.filter((c) => !isSameEntity(c, id)),
        })),

    clearChats: () =>
        set({
            chats: [],
            loading: false,
            error: null,
            activeChatId: null,
        }),

    setActiveChatId: (id) => set({ activeChatId: id }),

    applyIncomingMessage: (chatId, { last_message, sended_at, incrementUnread, channelId, topicId, isSystem, senderId, isMy }) =>
        set((state) => ({
            chats: state.chats.map((c) => {
                // Если пришел channelId — ищем канал по нему.
                // Для канала getChatId возвращает communities.id (если нет channel_id в данных),
                // поэтому проверяем и getChannelId, и getChatId.
                // Если channelId нет — ищем группу или ЛС по chatId.
                let isTarget: boolean;
                if (channelId) {
                    isTarget =
                        getChannelId(c) === channelId || getChatId(c) === channelId;
                } else {
                    isTarget = getChatId(c) === chatId;
                }

                if (!isTarget) return c;

                // Проверяем, открыт ли именно этот чат или этот конкретный топик сейчас.
                // Для каналов сравниваем по channelId, иначе по chatId.
                const isActive = channelId
                    ? state.activeChatId === channelId
                    : state.activeChatId === chatId;

                return {
                    ...c,
                    last_message,
                    sended_at,
                    last_message_sender_id: senderId ?? c.last_message_sender_id,
                    last_message_is_my: isMy ?? c.last_message_is_my,
                    // Если сообщение пришло в канал, обновляем его актуальный topic_id (chat_id)
                    ...(channelId ? { chat_id: chatId } : {}),
                    // Сохраняем ID топика для канала, чтобы отображать название топика в карточке
                    ...(channelId && topicId ? { last_message_topic_id: topicId } : {}),
                    // Не учитываем системные сообщения в unread
                    unread_messages:
                        incrementUnread && !isActive && !isSystem
                            ? (c.unread_messages || 0) + 1
                            : c.unread_messages,
                };
            }),
        })),
}));

// --- ВСПОМОГАТЕЛЬНЫЕ ХЕЛПЕРЫ ---

// 1. Получить channel_id (вернет string, если это канал, иначе null)
export const getChannelId = (chat: StartСommunitiesData): string | null => {
    const c = chat as { channel_id?: string; communities?: { channel_id?: string } };
    const id = c.channel_id || c.communities?.channel_id;
    return id ? String(id) : null;
};

// 2. Получить topic_id (вернет string только если это канал, иначе null)
export const getTopicId = (chat: StartСommunitiesData): string | null => {
    const channelId = getChannelId(chat);
    if (!channelId) return null;

    const c = chat as { chat_id?: string; communities?: { id?: string; chat_id?: string } };
    const id = c.chat_id || c.communities?.chat_id || c.communities?.id;
    return id ? String(id) : null;
};

// 3. Универсальный ID для рендера списков (key в React) и идентификации
export const getChatId = (chat: StartСommunitiesData): string => {
    const channelId = getChannelId(chat);
    if (channelId) return channelId;

    if (chat.type === "personal_chat") {
        const pc = chat.communities as { id?: string; user_id?: string };
        return String(pc.id || pc.user_id);
    }

    const c = chat as { chat_id?: string; communities?: { id?: string } };
    return String(c.chat_id || c.communities?.id || Math.random());
};

// 4. Внутренняя проверка: относится ли переданный ID к этому элементу списка
const isSameEntity = (chat: StartСommunitiesData, targetId: string): boolean => {
    return (
        getChatId(chat) === targetId ||
        getChannelId(chat) === targetId ||
        getTopicId(chat) === targetId
    );
};
