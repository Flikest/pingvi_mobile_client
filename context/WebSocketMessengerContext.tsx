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
  const connectingRef = useRef(false);
  const [sessionId, setSessionId] = useState<string>('');

  const presence = useUserPresence();
  // presence — новый объект на каждом рендере (zustand/context без мемоизации),
  // поэтому держим его в ref: connectWebSocket не должен зависеть от presence,
  // иначе сокет пересоздаётся на каждый рендер провайдера.
  const presenceRef = useRef(presence);
  presenceRef.current = presence;

  useEffect(() => {
    const loadSessionId = async () => {
      const id = await getToken("session_id");
      setSessionId(id || '');
    };
    loadSessionId();
  }, []);

  const connectWebSocket = useCallback((): WebSocket | null => {
    if (!sessionId) {
      return null;
    }
    // Защита от двойного коннекта (StrictMode / повторный вызов до onopen)
    if (connectingRef.current) {
      return null;
    }
    connectingRef.current = true;

    // Закрываем существующее соединение если есть — БЕЗ вызова onclose,
    // чтобы старый сокет не запустил reconnect и не породил второй коннект
    if (ws.current) {
      ws.current.onopen = null;
      ws.current.onmessage = null;
      ws.current.onclose = null;
      ws.current.onerror = null;
      ws.current.close();
      ws.current = null;
    }

    const url = `ws://192.168.0.110:8082/v1/ws/${sessionId}`;
    console.log('Connecting to WebSocket:', url);

    const socket = new WebSocket(url);
    ws.current = socket;

    socket.onopen = () => {
      connectingRef.current = false;
      setIsReady(true);
      reconnectAttempts.current = 0;
      console.log('WS global open');
    };

    socket.onmessage = (event) => {
      const raw = event.data;
      if (typeof raw !== 'string') {
        // Бинарные фреймы (ping/pong/служебные) не парсим
        console.log('[WS] non-string frame:', typeof raw);
        return;
      }

      // Heartbeat-строки (если сервер шлёт текстом) — молча игнорируем
      if (raw === 'ping' || raw === 'pong' || raw === 'ok') {
        return;
      }

      try {
        const message = JSON.parse(raw) as ServerMessage;

        if (message.Operation === 'user_status' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presenceRef.current.presences);
          for (const s of statusList) {
            if (s && s.user_id) {
              next.set(s.user_id, s);
            }
          }
          presenceRef.current.setPresenties(next);
          presenceRef.current.updateOnlineUsers(statusList.map((s) => s.user_id), true);
          return;
        }

        if (message.Operation === 'typing' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presenceRef.current.presences);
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
          presenceRef.current.setPresenties(next);
          return;
        }

        if (message.Operation === 'read' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presenceRef.current.presences);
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
          presenceRef.current.setPresenties(next);
          return;
        }

        if (message.Operation === 'user_offline' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presenceRef.current.presences);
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
              presenceRef.current.updateOnlineUsers([s.user_id], false);
            }
          }
          presenceRef.current.setPresenties(next);
          return;
        }

        if (message.Operation === 'user_online' && Array.isArray(message.Statuses)) {
          const statusList = message.Statuses as Statuses[];
          const next = new Map(presenceRef.current.presences);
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
              presenceRef.current.updateOnlineUsers([s.user_id], true);
            }
          }
          presenceRef.current.setPresenties(next);
          return;
        }

        setVal(raw);
      } catch (error) {
        // Сервер прислал не-JSON — логируем содержимое для диагностики
        console.warn('[WS] parse failed, raw =', raw.slice(0, 300), error);
        setVal(raw);
      }
    };

    socket.onclose = (e) => {
      connectingRef.current = false;
      setIsReady(false);
      const isCurrent = ws.current === socket;
      console.log('WS close', {
        isCurrent,
        code: e.code,
        reason: e.reason,
        wasClean: e.wasClean,
      });

      // Reconnect только для актуального сокета — «висящие» старые не должны
      // порождать дополнительные соединения
      if (!isCurrent) return;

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

    socket.onerror = () => {
      // Само событие error не содержит причины — детали придут в onclose
      console.warn('WS error event (details in onclose)');
    };

    return socket;
  }, [sessionId]);

  useEffect(() => {
    // Локальная ссылка: cleanup закроет именно тот сокет, что создал этот запуск,
    // даже если StrictMode запустит эффект дважды
    const created = connectWebSocket();

    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
        reconnectTimeout.current = null;
      }
      if (created) {
        created.onopen = null;
        created.onmessage = null;
        created.onclose = null;
        created.onerror = null;
        try {
          created.close();
        } catch {
          // ignore
        }
      }
      if (ws.current === created) {
        ws.current = null;
      }
      connectingRef.current = false;
    };
  }, [connectWebSocket]);

  const sendData = useCallback((message: ServerMessage) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    } else {
      console.warn('Невозможно отправить: соединение не готово', message.Operation);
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
