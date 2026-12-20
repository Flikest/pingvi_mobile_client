import { ServerMessage } from "@/dto/messages";
import { getToken, subscribeTokenChange } from "@/tokens/tokenStorage";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type MessengerMessageHandler = (raw: string, parsed: ServerMessage | null) => void;

interface WebSocketMessengerContextType {
  isReady: boolean;
  sendData: (message: ServerMessage) => void;
  /**
   * Подписка на все входящие сообщения (кроме ping/pong/ok и бинарных фреймов).
   * Новому подписчику сразу отдаётся последний снимок presence (`user_status`
   * с непустым `statuses`), если он уже приходил — чтобы не потерять init.
   * Возвращает функцию отписки.
   */
  subscribe: (handler: MessengerMessageHandler) => () => void;
}

export const WebSocketMessengerContext = createContext<WebSocketMessengerContextType | undefined>(undefined);

interface WebSocketProviderProps {
  children: ReactNode;
}

export const WebSocketMessengerProvider = ({ children }: WebSocketProviderProps) => {
  const [isReady, setIsReady] = useState(false);
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempts = useRef(0);
  const connectingRef = useRef(false);
  const [sessionId, setSessionId] = useState<string>('');

  const subscribersRef = useRef(new Set<MessengerMessageHandler>());
  // Последний снимок presence: `operation === 'user_status'` && statuses.length > 0
  const lastPresenceSnapshotRef = useRef<{ raw: string; parsed: ServerMessage } | null>(null);

  const subscribe = useCallback((handler: MessengerMessageHandler) => {
    const snapshot = lastPresenceSnapshotRef.current;
    if (snapshot) {
      try {
        handler(snapshot.raw, snapshot.parsed);
      } catch (e) {
        console.warn('[WS] replay snapshot handler error', e);
      }
    }
    subscribersRef.current.add(handler);
    return () => {
      subscribersRef.current.delete(handler);
    };
  }, []);

  // Загружаем текущий session_id при старте и подписываемся на его запись/удаление
  useEffect(() => {
    let isMounted = true;

    const loadSessionId = async () => {
      const id = await getToken("session_id");
      if (isMounted) {
        setSessionId(id || '');
      }
    };

    loadSessionId();

    const unsubscribe = subscribeTokenChange((key, value) => {
      if (key === "session_id" && isMounted) {
        reconnectAttempts.current = 0;
        setSessionId(value || '');
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const connectWebSocket = useCallback((): WebSocket | null => {
    if (!sessionId) return null;
    if (connectingRef.current) return null;
    connectingRef.current = true;

    if (ws.current) {
      ws.current.onopen = null;
      ws.current.onmessage = null;
      ws.current.onclose = null;
      ws.current.onerror = null;
      ws.current.close();
      ws.current = null;
    }

    const url = `ws://192.168.0.110:8082/v1/ws/${sessionId}`;

    const socket = new WebSocket(url);
    ws.current = socket;

    socket.onopen = () => {
      connectingRef.current = false;
      setIsReady(true);
      reconnectAttempts.current = 0;
    };

    socket.onmessage = (event) => {
      const raw = event.data;
      if (typeof raw !== 'string') {
        return;
      }

      if (raw === 'ping' || raw === 'pong' || raw === 'ok') {
        return;
      }

      let parsed: ServerMessage | null = null;
      try {
        parsed = JSON.parse(raw) as ServerMessage;
      } catch (error) {
        console.warn('[WS] parse failed, raw =', raw.slice(0, 300), error);
      }

      if (
        parsed &&
        parsed.operation === 'user_status' &&
        Array.isArray(parsed.statuses) &&
        parsed.statuses.length > 0
      ) {
        lastPresenceSnapshotRef.current = { raw, parsed };
      }

      for (const handler of subscribersRef.current) {
        try {
          handler(raw, parsed);
        } catch (e) {
          console.warn('[WS] handler error', e);
        }
      }
    };

    socket.onclose = (e) => {
      connectingRef.current = false;
      setIsReady(false);
      const isCurrent = ws.current === socket;

      if (!isCurrent) return;

      if (reconnectAttempts.current < 10) {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
        reconnectAttempts.current += 1;

        reconnectTimeout.current = setTimeout(() => {
          connectWebSocket();
        }, delay);
      }
    };

    socket.onerror = () => {
      console.warn('WS error event (details in onclose)');
    };

    return socket;
  }, [sessionId]);

  useEffect(() => {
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
        try { created.close(); } catch {}
      }
      if (ws.current === created) ws.current = null;
      connectingRef.current = false;
      setIsReady(false);
    };
  }, [connectWebSocket]);

  const sendData = useCallback((message: ServerMessage) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    } else {
      console.warn('Невозможно отправить: соединение не готово', message.operation);
    }
  }, []);

  const contextValue = useMemo(() => ({
    isReady,
    sendData,
    subscribe,
  }), [isReady, sendData, subscribe]);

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
