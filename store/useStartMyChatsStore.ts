// store/useStartMyChatsStore.ts
import { StartСommunitiesData } from "@/dto/chats";
import { create } from "zustand";

export const getChatId = (chat: StartСommunitiesData): string => {
  const c = chat.communities as any;
  return String(c?.id ?? c?.chat_id ?? c?.user_id ?? "");
};

type CreateChatOperation =
  | "create_channel"
  | "create_group"
  | "create_personal_chat";

type IncomingMessageLike = {
  chat_id?: string;
  channel_id?: string;
  sender_id?: string;
  message?: string;
  is_my?: boolean;
  is_system?: boolean;
  created_at?: string;
  updated_at?: string;
  name?: string;
  description?: string;
  icon_urls?: string[];
  topics?: any[];
  [key: string]: any;
};

type StartMyChatsState = {
  chats: StartСommunitiesData[];
  loading: boolean;
  error: string | null;
  activeChatId: string | null;

  setChats: (chats: StartСommunitiesData[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setActiveChatId: (id: string | null) => void;

  addChat: (chat: StartСommunitiesData) => void;
  upsertChat: (chat: StartСommunitiesData) => void;

  updateChat: (
    chatId: string,
    patch: Partial<StartСommunitiesData> & { unread_messages?: number }
  ) => void;

  applyIncomingMessage: (
    chatId: string,
    patch: {
      last_message: any;
      sended_at: string;
      incrementUnread: boolean;
      channelId?: string | null;
      topicId?: string;
      isSystem?: boolean;
      senderId?: string;
      isMy?: boolean;
    }
  ) => void;

  applyCreateChat: (
    operation: CreateChatOperation,
    message: IncomingMessageLike
  ) => void;
};

const buildChatFromCreate = (
  operation: CreateChatOperation,
  message: IncomingMessageLike
): StartСommunitiesData | null => {
  // Для канала: channel_id — ID канала, chat_id — ID дефолтного топика.
  // Для группы/личного чата: chat_id — ID чата (channel_id может отсутствовать).
  const channelId = message.channel_id ?? message.chat_id;
  if (!channelId) return null;

  const type: StartСommunitiesData["type"] =
    operation === "create_channel"
      ? "channel"
      : operation === "create_group"
      ? "group"
      : "personal_chat";

  const communities: any = {
    id: channelId,
    name: message.name ?? "New chat",
    description: message.description ?? "",
    icon_urls: message.icon_urls ?? [],
    topics: message.topics ?? [],
  };

  if (type === "personal_chat") {
    communities.user_id = message.sender_id ?? channelId;
    communities.avatar = message.icon_urls ?? [];
  }
  if (type === "group") {
    communities.avatar_links = message.icon_urls ?? [];
  }

  return {
    type,
    communities,
    last_message: message.message ?? null,
    sended_at: message.created_at ?? new Date().toISOString(),
    unread_messages: 0,
  } as StartСommunitiesData;
};

export const useStartMyChatsStore = create<StartMyChatsState>((set, get) => ({
  chats: [],
  loading: false,
  error: null,
  activeChatId: null,

  setChats: (chats) => set({ chats }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setActiveChatId: (id) => set({ activeChatId: id }),

  addChat: (chat) => {
    const id = getChatId(chat);
    if (!id) return;
    const exists = get().chats.some((c) => getChatId(c) === id);
    if (exists) return;
    set({ chats: [...get().chats, chat] });
  },

  upsertChat: (chat) => {
    const id = getChatId(chat);
    if (!id) return;
    const current = get().chats;
    const idx = current.findIndex((c) => getChatId(c) === id);
    if (idx === -1) {
      set({ chats: [...current, chat] });
    } else {
      const next = current.slice();
      next[idx] = { ...next[idx], ...chat };
      set({ chats: next });
    }
  },

  updateChat: (chatId, patch) => {
    if (!chatId) return;
    set({
      chats: get().chats.map((c) =>
        getChatId(c) === chatId ? { ...c, ...patch } : c
      ),
    });
  },

  applyIncomingMessage: (chatId, patch) => {
    if (!chatId) return;
    const current = get().chats;
    const idx = current.findIndex((c) => getChatId(c) === chatId);
    if (idx === -1) return;

    const prev = current[idx];
    const prevUnread = prev.unread_messages ?? 0;
    const nextUnread = patch.incrementUnread ? prevUnread + 1 : prevUnread;

    const next = current.slice();
    next[idx] = {
      ...prev,
      last_message: patch.last_message,
      sended_at: patch.sended_at,
      unread_messages: nextUnread,
    };
    set({ chats: next });
  },

  applyCreateChat: (operation, message) => {
    const chat = buildChatFromCreate(operation, message);
    if (!chat) return;
    get().upsertChat(chat);
  },
}));
