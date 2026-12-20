import '@/polyfills';

import { AppAlertProvider } from "@/alert/Alert";
import { getChannelSnapshotById } from "@/api/channels";
import { getGroupSnapshotById } from "@/api/groups";
import { VoiceFullscreenModal } from "@/components/voice/VoiceFullscreenModal";
import { VoiceMiniBar } from "@/components/voice/VoiceMiniBar";
import { VoiceRoomProvider } from "@/context/VoiceRoomProvider";
import { WebSocketMessengerProvider } from "@/context/WebSocketMessengerContext";
import { getDatabase, MessageModel } from "@/database/database";
import { StartСommunitiesData } from "@/dto/chats";
import { GlobalMediaOverlay } from "@/hooks/useMediaPlayer";
import { useMessengerSubscription } from "@/hooks/useMessengerSubscription";
import { displayChatNotification } from "@/notifications/Notifications";
import { useStartMyChatsStore } from "@/store/useStartMyChatsStore";
import { useUserPresence } from "@/store/useUserPresence";
import { Q } from "@nozbe/watermelondb";
import { getMessaging, onMessage, RemoteMessage } from '@react-native-firebase/messaging';
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-get-random-values';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import SystemNavigationBar from 'react-native-system-navigation-bar';

const ZERO_UUID = "00000000-0000-0000-0000-000000000000";

type BufferedMessagePatch = {
  last_message: any;
  sended_at: string;
  incrementUnread: boolean;
  channelId: string | null;
  topicId?: string;
  isSystem?: boolean;
  senderId?: string;
  isMy?: boolean;
};

const pendingMessagesByChat = new Map<string, BufferedMessagePatch>();

const normalizeSendedAt = (raw: unknown): string => {
  if (typeof raw === "string" && raw.length > 0 && !raw.startsWith("0001-01-01")) {
    return raw;
  }
  return new Date().toISOString();
};

const getLatestMessageFromDB = async (chatId: string) => {
  const db = getDatabase();
  if (!db) return null;

  try {
    const records = await db
      .get<MessageModel>("messages")
      .query(Q.where("chat_id", chatId), Q.sortBy("created_at", Q.desc), Q.take(1))
      .fetch();

    const last = records[0];
    if (!last) return null;

    return {
      id: last.id,
      chat_id: last.chatId,
      sender_id: last.senderId,
      message: last.message,
      is_my: last.isMy,
      is_system: last.isSystem,
      reply_to_id: last.replyToId ?? "",
      created_at: String(last.createdAt.getTime()),
      updated_at: last.updatedAt ? String(last.updatedAt.getTime()) : undefined,
    };
  } catch (e) {
    console.warn("[WS] getLatestMessageFromDB failed:", e);
    return null;
  }
};

export const GlobalMessengerSubscriber = () => {
  const applyIncomingMessage = useStartMyChatsStore((s) => s.applyIncomingMessage);
  const upsertChat = useStartMyChatsStore((s) => s.upsertChat);

  useMessengerSubscription((_raw, parsed) => {
    if (!parsed) return;

    // 1. Создание чатов / каналов / групп
    if (
      parsed.operation === "create_channel" ||
      parsed.operation === "create_group" ||
      parsed.operation === "create_personal_chat"
    ) {
      (async () => {
        try {
          if (parsed.operation === "create_channel") {
            const channelId = parsed.message?.channel_id as string;
            if (!channelId || channelId === ZERO_UUID) return;

            const res = await getChannelSnapshotById(channelId);
            const rawChannel = (res as any)?.channel ?? res;
            if (!rawChannel || "error" in rawChannel) return;

            const normalizedChannel: StartСommunitiesData = {
              ...rawChannel,
              type: rawChannel.type || "channel",
              communities: rawChannel.communities ?? rawChannel,
              sended_at: normalizeSendedAt(rawChannel.sended_at),
            };

            upsertChat(normalizedChannel);

            const buffered = pendingMessagesByChat.get(channelId);
            if (buffered) {
              pendingMessagesByChat.delete(channelId);
              applyIncomingMessage(channelId, buffered);
            }
          } else if (parsed.operation === "create_group") {
            const groupId = parsed.message?.chat_id;
            if (!groupId || groupId === ZERO_UUID) return;

            const res = await getGroupSnapshotById(groupId);
            const rawGroup = (res as any)?.group ?? res;
            if (!rawGroup || "error" in rawGroup) return;

            const normalizedGroup: StartСommunitiesData = {
              ...rawGroup,
              type: rawGroup.type || "group",
              communities: rawGroup.communities ?? rawGroup,
              sended_at: normalizeSendedAt(rawGroup.sended_at),
            };

            upsertChat(normalizedGroup);

            const buffered = pendingMessagesByChat.get(groupId);
            if (buffered) {
              pendingMessagesByChat.delete(groupId);
              applyIncomingMessage(groupId, buffered);
            }
          } else if (parsed.operation === "create_personal_chat") {
            const rawChat = parsed.message as any;
            const chatId = rawChat?.chat_id ?? rawChat?.id;
            if (!chatId || chatId === ZERO_UUID) return;

            const normalizedPersonalChat: StartСommunitiesData = {
              type: "personal_chat",
              communities: rawChat.communities ?? rawChat,
              unread_messages: rawChat.unread_messages ?? 0,
              last_message: rawChat.last_message ?? null,
              sended_at: normalizeSendedAt(rawChat.sended_at ?? rawChat.created_at),
            } as StartСommunitiesData;

            upsertChat(normalizedPersonalChat);

            const buffered = pendingMessagesByChat.get(chatId);
            if (buffered) {
              pendingMessagesByChat.delete(chatId);
              applyIncomingMessage(chatId, buffered);
            }
          }
        } catch (e) {
          console.warn("[WS] failed to fetch full chat:", e);
        }
      })();
      return;
    }
    // 2. Онлайн-статусы и индикатор набора текста
    if (parsed.operation === "user_status_update") {
      const senderId = parsed.message?.sender_id;
      const updateChatId = parsed.message?.chat_id;
      const updateChannelId = parsed.channel_id ?? parsed.message?.channel_id;
      const targetId = updateChannelId ?? updateChatId;
      if (!senderId || !targetId) return;

      const presence = useUserPresence.getState();
      const next = new Map(presence.presences);
      const cur = next.get(senderId) ?? {
        user_id: senderId,
        user_name: "",
        active_chat: "",
        typing_chat: "",
        is_online: "",
        last_seen: "",
      };

      if (parsed.status === "typing_start") {
        next.set(senderId, { ...cur, typing_chat: targetId });
      } else if (parsed.status === "typing_stop") {
        next.set(senderId, { ...cur, typing_chat: "" });
      } else if (parsed.status === "active_chat_changed") {
        next.set(senderId, { ...cur, active_chat: targetId });
      } else {
        return;
      }

      presence.setPresenties(next);
      return;
    }

    if (parsed.operation === "user_status") {
      if (Array.isArray(parsed.statuses) && parsed.statuses.length > 0) {
        const presence = useUserPresence.getState();
        const next = new Map(presence.presences);
        for (const s of parsed.statuses) {
          next.set(s.user_id, {
            user_id: s.user_id,
            user_name: s.user_name,
            active_chat: s.active_chat,
            typing_chat: s.typing_chat,
            is_online: s.is_online,
            last_seen: s.last_seen,
          } as any);
        }
        presence.setPresenties(next);
        presence.setOnlineUsers(
          parsed.statuses
            .filter((s) => String(s.is_online) === "true")
            .map((s) => s.user_id)
        );
      }
      return;
    }

    // 3. Сообщения: сохранение в WatermelonDB + обновление списка чатов
    if (
      parsed.operation !== "send" &&
      parsed.operation !== "update" &&
      parsed.operation !== "delete"
    ) {
      return;
    }

    const msg = parsed.message;
    if (!msg) return;

    const rawChannelId = (msg as { channel_id?: string }).channel_id ?? null;
    const channelId =
      rawChannelId && rawChannelId !== "0" && rawChannelId !== ZERO_UUID
        ? rawChannelId
        : null;
    const topicId = msg.chat_id ?? null;
    if (!channelId && !topicId) return;

    const searchKey = channelId ?? topicId!;

    (async () => {
      const db = getDatabase();

      if (parsed.operation === "delete") {
        try {
          if (db) {
            await MessageModel.deleteMessage(db, msg.id);
          }
        } catch (e) {
          console.warn("[WS] deleteMessage in DB failed:", e);
        }

        const latestMsg = await getLatestMessageFromDB(msg.chat_id);

        applyIncomingMessage(searchKey, {
          last_message: latestMsg,
          sended_at: latestMsg?.created_at ?? msg.created_at,
          incrementUnread: false,
          channelId,
          topicId: topicId ?? undefined,
          isSystem: latestMsg?.is_system ?? false,
          senderId: latestMsg?.sender_id,
          isMy: latestMsg?.is_my,
        });
        return;
      }

      if (!msg.message) return;

      if (db) {
        try {
          if (parsed.operation === "send") {
            await MessageModel.createMessage(db, {
              id: msg.id,
              chatId: msg.chat_id,
              senderId: msg.sender_id,
              message: msg.message,
              isMy: msg.is_my,
              isSystem: msg.is_system,
              replyToId: msg.reply_to_id || null,
              createdAt: msg.created_at,
              updatedAt: msg.updated_at,
            });
          } else if (parsed.operation === "update") {
            await MessageModel.updateMessage(db, msg.id, {
              message: msg.message,
              isMy: msg.is_my,
              isSystem: msg.is_system,
            });
          }
        } catch (e) {
          console.warn("[WS] persist message in DB failed:", e);
        }
      }

      const activeChatId = useStartMyChatsStore.getState().activeChatId;
      const isChatCurrentlyOpen =
        activeChatId === searchKey || (topicId != null && activeChatId === topicId);

      const isSendOperation = parsed.operation === "send";

      const patch: BufferedMessagePatch = {
        last_message: msg as any,
        sended_at: msg.created_at,
        incrementUnread:
          isSendOperation && !msg.is_my && !msg.is_system && !isChatCurrentlyOpen,
        channelId,
        topicId: topicId ?? undefined,
        isSystem: msg.is_system,
        senderId: msg.sender_id,
        isMy: msg.is_my,
      };

      const existsInStore = useStartMyChatsStore.getState().chats.some(
        (c: any) =>
          c?.communities?.id === searchKey ||
          c?.channel_id === searchKey ||
          c?.chat_id === searchKey ||
          c?.id === searchKey
      );

      if (!existsInStore) {
        pendingMessagesByChat.set(searchKey, patch);
        return;
      }

      applyIncomingMessage(searchKey, patch);
    })();
  });

  return null;
};



export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    "MyCustomFont": require("@/assets/fonts/Eitai.otf"),
  });

  const activeChatId = useStartMyChatsStore((s) => s.activeChatId);

  useEffect(() => {
    const messagingInstance = getMessaging();
    const unsubscribe = onMessage(
      messagingInstance,
      async (remoteMessage: RemoteMessage) => {
        await displayChatNotification(remoteMessage.data);
      }
    );

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (Platform.OS === 'android') {
      SystemNavigationBar.stickyImmersive().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#0a0c10' }}>
      <SafeAreaProvider>
        <AppAlertProvider>
          <VoiceRoomProvider>
            <WebSocketMessengerProvider>
                <GlobalMessengerSubscriber />
                  <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="index" options={{ animation: "none", autoHideHomeIndicator: true }} />
                    <Stack.Screen name="coin-page" options={{ animation: "none", autoHideHomeIndicator: true }} />
                    <Stack.Screen name="country-info" options={{ animation: "none", autoHideHomeIndicator: true }} />
                    <Stack.Screen name="create-wallet" options={{ animation: "none", autoHideHomeIndicator: true }} />
                    <Stack.Screen name="login" options={{ animation: "none", autoHideHomeIndicator: true }} />
                    <Stack.Screen name="profile" options={{ animation: "none", autoHideHomeIndicator: true }} />
                    <Stack.Screen name="register" options={{ animation: "none", autoHideHomeIndicator: true }} />
                    <Stack.Screen name="restore-wallet" options={{ animation: "none", autoHideHomeIndicator: true }} />
                    <Stack.Screen name="settings" options={{ animation: "none", autoHideHomeIndicator: true }} />
                    <Stack.Screen name="wallet" options={{ animation: "none", autoHideHomeIndicator: true }} />
                  </Stack>

                  <VoiceMiniBar chatId={activeChatId ?? "main"} />
                  <VoiceFullscreenModal chatId={activeChatId ?? "main"} />
                <GlobalMediaOverlay />
            </WebSocketMessengerProvider>
          </VoiceRoomProvider>
        </AppAlertProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
