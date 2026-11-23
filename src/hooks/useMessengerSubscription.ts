import { useMessengerWebSocket } from '@/context/WebSocketMessengerContext';
import type { ServerMessage } from '@/dto/messages';
import { useStartMyChatsStore } from '@/store/useStartMyChatsStore';

// Helper to parse WebSocket message to ServerMessage format
const parseWsMessage = (raw: string): ServerMessage | null => {
  try {
    const parsed = JSON.parse(raw) as ServerMessage;
    return parsed;
  } catch (error) {
    console.warn('[WS] parse failed', error);
    return null;
  }
};

export const useMessengerSubscription = (onMessage?: (raw: string, parsed: ServerMessage | null) => void) => {
  const { subscribe, isReady } = useMessengerWebSocket();
  const { applyIncomingMessage } = useStartMyChatsStore();

  useEffect(() => {
    if (!isReady) return;

    const unsubscribe = subscribe((raw, parsed) => {
      if (!parsed) return;

      // Always provide raw and parsed to the optional callback
      onMessage?.(raw, parsed);

      // Handle different operations - message, channel, group operations
      switch (parsed.operation) {
        case 'send':
        case 'update':
        case 'delete': {
          const msg = parsed.message;
          if (!msg?.chat_id) return;

          applyIncomingMessage(msg.chat_id, {
            last_message: msg.message,
            sended_at: msg.created_at,
            incrementUnread: !msg.is_my && !msg.is_system,
            channelId: msg.channel_id,
            topicId: msg.reply_to_id,
            isSystem: msg.is_system,
            senderId: msg.sender_id,
            isMy: msg.is_my,
          });
          break;
        }

        case 'create_channel':
        case 'create_group': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: parsed.message?.message || 'New channel created',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }

        case 'join_channel':
        case 'leave_group':
        case 'kick_group': {
          const chatId = parsed.message?.chat_id;
          const senderId = parsed.message?.sender_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: parsed.message?.message || '',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
              senderId: senderId,
            });
          }
          break;
        }

        case 'user_status': {
          const statuses = parsed.statuses;
          if (statuses && statuses.length > 0) {
            statuses.forEach((status: any) => {
              applyIncomingMessage(status.active_chat, {
                last_message: status.user_name || '',
                sended_at: status.last_seen || new Date().toISOString(),
                incrementUnread: false,
                isSystem: true,
              });
            });
          }
          break;
        }

        case 'typing_start':
        case 'typing_stop': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: `${parsed.message?.sender_id || 'User'} is typing...`,
              sended_at: new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }
        // ===== DIRECTORY OPERATIONS =====
        case 'create_directory': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: 'Directory created',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }

        case 'update_directory': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: 'Directory updated',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }

        case 'delete_directory': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: 'Directory deleted',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }

        // ===== TOPIC OPERATIONS =====
        case 'create_topic': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: 'Topic created',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }

        case 'update_topic': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: 'Topic updated',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }

        case 'delete_topic': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: 'Topic deleted',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }

        // ===== GROUP OPERATIONS =====
        case 'create_group': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: 'Group created',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }

        case 'delete_group': {
          const chatId = parsed.message?.chat_id;
          if (chatId) {
            applyIncomingMessage(chatId, {
              last_message: 'Group deleted',
              sended_at: parsed.message?.created_at || new Date().toISOString(),
              incrementUnread: false,
              isSystem: true,
            });
          }
          break;
        }

      }
    });

    return () => {
      unsubscribe();
    };
  }, [isReady, subscribe, applyIncomingMessage, onMessage]);

  return null;
};
