import { ServerMessage, Statuses } from "@/dto/messages";
import { useUserPresence } from "@/store/useUserPresence";
import { getToken } from "@/tokens/tokenStorage";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

interface WebSocketMessengerContextType {
  isReady: boolean;
  val: string | null;
  sendData: (message: ServerMessage) => void;
  presence: ReturnType<typeof useUserPresence>;
}

export const WebSocketMessengerContext = createContext<WebSocketMessengerContextType | undefined>(undefined);

interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketMessengerProvider = ({ children }: WebSocketProviderProps) => {
  const [isReady, setIsReady] = useState(false);
  const [val, setVal] = useState<string | null>(null);
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempts = useRef(0);
  const [sessionId, setSessionId] = useState<string>('');

  const presence = useUserPresence();

  useEffect(() => {
    const loadSessionId = async () => {
      const id = await getToken("session_id");
      setSessionId(id || '');
    };
    loadSessionId();
  }, []);

  const connectWebSocket = useCallback(() => {
    if (!sessionId) {
      return;
    }

    // Закрываем существующее соединение если есть
    if (ws.current) {
      ws.current.close();
      ws.current = null;
    }

    const url = `ws://192.168.0.110:8082/v1/ws/${sessionId}`;
    console.log('Connecting to WebSocket:', url);

    ws.current = new WebSocket(url);

    ws.current.onopen = () => {
      setIsReady(true);
      reconnectAttempts.current = 0;
      console.log('WS global open');
    };

    ws.current.onmessage = (event) => {
      const raw = event.data;
      if (typeof raw !== 'string') {
        return;
      }

      try {
        const message = JSON.parse(raw) as ServerMessage;

        if (message.Operation === 'user_status' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presence.presences);
          for (const s of statusList) {
            if (s && s.user_id) {
              next.set(s.user_id, s);
            }
          }
          presence.setPresenties(next);
          presence.updateOnlineUsers(statusList.map((s) => s.user_id), true);
          return;
        }

        if (message.Operation === 'typing' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presence.presences);
          for (const s of statusList) {
            if (s && s.user_id) {
              const current = next.get(s.user_id) ?? {
                user_id: s.user_id,
                active_chat: '',
                typing_chat: '',
                is_online: '',
                last_seen: '',
              };
              next.set(s.user_id, {
                ...current,
                typing_chat: s.typing_chat,
              });
            }
          }
          presence.setPresenties(next);
          return;
        }

        if (message.Operation === 'read' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presence.presences);
          for (const s of statusList) {
            if (s && s.user_id) {
              const current = next.get(s.user_id) ?? {
                user_id: s.user_id,
                active_chat: '',
                typing_chat: '',
                is_online: '',
                last_seen: '',
              };
              next.set(s.user_id, {
                ...current,
                active_chat: s.active_chat,
              });
            }
          }
          presence.setPresenties(next);
          return;
        }

        if (message.Operation === 'user_offline' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presence.presences);
          for (const s of statusList) {
            if (s && s.user_id) {
              const current = next.get(s.user_id) ?? {
                user_id: s.user_id,
                active_chat: '',
                typing_chat: '',
                is_online: '',
                last_seen: '',
              };
              next.set(s.user_id, {
                ...current,
                is_online: 'offline',
              });
              presence.updateOnlineUsers([s.user_id], false);
            }
          }
          presence.setPresenties(next);
          return;
        }

        if (message.Operation === 'user_online' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presence.presences);
          for (const s of statusList) {
            if (s && s.user_id) {
              const current = next.get(s.user_id) ?? {
                user_id: s.user_id,
                active_chat: '',
                typing_chat: '',
                is_online: '',
                last_seen: '',
              };
              next.set(s.user_id, {
                ...current,
                is_online: 'online',
              });
              presence.updateOnlineUsers([s.user_id], true);
            }
          }
          presence.setPresenties(next);
          return;
        }

        setVal(raw);
      } catch (error) {
        console.warn('Failed to parse WebSocket message', error);
        setVal(raw);
      }
    };

    ws.current.onclose = () => {
      setIsReady(false);
      console.log('WS close');
      // Автоматическое переподключение с экспоненциальной задержкой
      if (reconnectAttempts.current < 10) {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
        reconnectAttempts.current += 1;
        console.log(`WS reconnecting in ${delay}ms (attempt ${reconnectAttempts.current})`);
        reconnectTimeout.current = setTimeout(() => {
          connectWebSocket();
        }, delay);
      }
    };

    ws.current.onerror = (error) => {
      console.error('WS error:', error);
      // Соединение закроется автоматически, onclose сработает и инициирует reconnect
    };
  }, [sessionId, presence]);

  useEffect(() => {
    connectWebSocket();

    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [connectWebSocket]);

  const sendData = useCallback((message: ServerMessage) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    } else {
      console.warn('Невозможно отправить: соединение не готово');
    }
  }, []);

  const contextValue = useMemo(() => ({
    isReady,
    val,
    sendData,
    presence,
  }), [isReady, val, sendData, presence]);

  return (
    <WebSocketMessengerContext.Provider value={contextValue}>
      {children}
    </WebSocketMessengerContext.Provider>
  );
};

export const useMessengerWebSocket = () => {
  const context = useContext(WebSocketMessengerContext);
  if (!context) {
    throw new Error('useMessengerWebSocket должен использоваться внутри WebSocketMessengerProvider');
  }
  return context;
};
